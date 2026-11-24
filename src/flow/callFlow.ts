import { hazardPhrase } from '../core/answer';
import { LANDMARK_MIN_CONFIDENCE } from '../core/parser';
import type {
    Effect,
    FlowCtx,
    FlowDeps,
    FlowInput,
    FlowResult,
    FlowStateName,
    Parsed,
} from '../core/types';

interface InternalCtx extends FlowCtx {
    depthAttempts?: number;
    restarted?: boolean;
    candidates?: string[];
    callbackLandmark?: string;
}

function cloneCtx(ctx: InternalCtx, patch: Partial<InternalCtx> = {}): InternalCtx {
    const next: InternalCtx = {
        ...ctx,
        ...(ctx.draft ? { draft: { ...ctx.draft } } : {}),
        ...(ctx.candidates ? { candidates: [...ctx.candidates] } : {}),
        ...patch,
    };
    return next;
}

function isSilence(input: FlowInput): input is { silence: true } {
    return 'silence' in input && input.silence === true;
}

function advanceReport(ctx: InternalCtx): FlowResult {
    const draft = ctx.draft ?? {};

    if (!draft.landmark) {
        if (ctx.candidates && ctx.candidates.length > 0) {
            return {
                next: 'collectReport',
                say: { key: 'pick_candidate', params: { options: ctx.candidates.slice(0, 3).join(', ') } },
                ctx,
                effects: [],
            };
        }
        return {
            next: 'collectReport',
            say: { key: 'ask_landmark' },
            ctx,
            effects: [],
        };
    }

    if (!draft.hazard) {
        return {
            next: 'collectReport',
            say: { key: 'ask_hazard' },
            ctx,
            effects: [],
        };
    }

    // Depth is optional for waterlogging (option a): ask explicitly up to 2 times, then proceed without depth.
    if (draft.hazard === 'waterlogging' && !draft.depth && (ctx.depthAttempts ?? 0) < 2) {
        const depthAttempts = (ctx.depthAttempts ?? 0) + 1;
        return {
            next: 'collectReport',
            say: { key: 'ask_depth' },
            ctx: cloneCtx(ctx, { depthAttempts }),
            effects: [],
        };
    }

    const phrase = hazardPhrase(draft.hazard, draft.depth, ctx.lang);
    if (draft.hazard === 'fallen_wire') {
        return {
            next: 'readBack',
            say: { key: 'wire_warning' },
            ctx,
            effects: [],
        };
    }

    return {
        next: 'awaitConfirm',
        say: {
            key: 'read_back',
            params: {
                landmark: draft.landmark,
                hazard: phrase,
                ...(draft.depth ? { depth: draft.depth } : {}),
            },
        },
        ctx,
        effects: [],
    };
}

function advanceRoute(ctx: InternalCtx, deps: FlowDeps): FlowResult {
    // TODO(team-decision): Item 4 — confirm with Tejas whether route answers use one turn (with endCall) or two turns.
    if (ctx.start && ctx.destination && !(ctx.candidates && ctx.candidates.length > 0)) {
        const text = deps.answerRoute(ctx.start, ctx.destination, ctx.lang);
        return {
            next: 'answered',
            say: { key: 'answer', params: { text } },
            ctx,
            effects: [{ type: 'endCall' }],
        };
    }

    if (ctx.candidates && ctx.candidates.length > 0) {
        return {
            next: 'collectRoute',
            say: { key: 'pick_candidate', params: { options: ctx.candidates.slice(0, 3).join(', ') } },
            ctx,
            effects: [],
        };
    }

    return {
        next: 'collectRoute',
        say: { key: ctx.destination && !ctx.start ? 'ask_start' : 'ask_destination' },
        ctx,
        effects: [],
    };
}

function handleRejectOrRestart(ctx: InternalCtx): FlowResult {
    if (!ctx.restarted) {
        const restartedCtx = cloneCtx(ctx, {
            draft: {},
            depthAttempts: 0,
            yesNoUnclearCount: 0,
            lowConfidenceCount: 0,
            candidates: undefined,
            restarted: true,
        });
        return {
            next: 'collectReport',
            say: { key: 'ask_landmark' },
            ctx: restartedCtx,
            effects: [],
        };
    }
    return {
        next: 'goodbye',
        say: { key: 'goodbye' },
        ctx,
        effects: [{ type: 'endCall' }],
    };
}

export function step(
    state: FlowStateName,
    input: FlowInput,
    ctx: FlowCtx,
    deps: FlowDeps,
): FlowResult {
    const cur = ctx as InternalCtx;

    // On the initial greeting turn, caller input is ignored and we transition to awaitIntent.
    if (state === 'greeting') {
        return {
            next: 'awaitIntent',
            say: { key: 'greeting' },
            ctx: cloneCtx(cur),
            effects: [],
        };
    }

    if (isSilence(input)) {
        const silenceCount = cur.silenceCount + 1;
        const nextCtx = cloneCtx(cur, { silenceCount });
        if (silenceCount >= 2) {
            return {
                next: 'goodbye',
                say: { key: 'goodbye' },
                ctx: nextCtx,
                effects: [{ type: 'endCall' }],
            };
        }
        return {
            next: state,
            say: { key: 'silence_reprompt' },
            ctx: nextCtx,
            effects: [],
        };
    }

    const parsed: Parsed = input;
    const baseCtx = cloneCtx(cur, {
        lang: parsed.language,
        silenceCount: 0,
    });

    if (state === 'awaitIntent') {
        if (parsed.intent === 'report') {
            const draft = {
                ...(parsed.landmark && parsed.confidence >= LANDMARK_MIN_CONFIDENCE
                    ? { landmark: parsed.landmark }
                    : {}),
                ...(parsed.hazard ? { hazard: parsed.hazard } : {}),
                ...(parsed.depth ? { depth: parsed.depth } : {}),
            };
            const nextCtx = cloneCtx(baseCtx, {
                draft,
                depthAttempts: 0,
                candidates: parsed.candidates?.slice(0, 3),
                lowConfidenceCount:
                    !draft.landmark && parsed.candidates?.length ? baseCtx.lowConfidenceCount + 1 : 0,
            });
            return advanceReport(nextCtx);
        }

        if (parsed.intent === 'ask') {
            const start =
                parsed.landmark && parsed.confidence >= LANDMARK_MIN_CONFIDENCE
                    ? parsed.landmark
                    : baseCtx.start;
            const destination = parsed.destination ?? baseCtx.destination;
            const nextCtx = cloneCtx(baseCtx, {
                start,
                destination,
                candidates: parsed.candidates?.slice(0, 3),
            });
            return advanceRoute(nextCtx, deps);
        }

        return {
            next: 'awaitIntent',
            say: { key: 'didnt_catch' },
            ctx: baseCtx,
            effects: [],
        };
    }

    if (state === 'collectReport') {
        const draft = { ...(baseCtx.draft ?? {}) };

        if (!draft.landmark) {
            const candidatePick =
                parsed.landmark &&
                (parsed.confidence >= LANDMARK_MIN_CONFIDENCE ||
                    baseCtx.candidates?.includes(parsed.landmark));
            if (candidatePick && parsed.landmark) {
                draft.landmark = parsed.landmark;
                if (!draft.hazard && parsed.hazard) draft.hazard = parsed.hazard;
                if (!draft.depth && parsed.depth) draft.depth = parsed.depth;
                return advanceReport(
                    cloneCtx(baseCtx, { draft, candidates: undefined, lowConfidenceCount: 0 }),
                );
            }

            const lowConfidenceCount = baseCtx.lowConfidenceCount + 1;
            if (lowConfidenceCount >= 3) {
                return {
                    next: 'goodbye',
                    say: { key: 'goodbye' },
                    ctx: cloneCtx(baseCtx, { lowConfidenceCount }),
                    effects: [{ type: 'endCall' }],
                };
            }

            const candidates = parsed.candidates?.slice(0, 3);
            return advanceReport(cloneCtx(baseCtx, { draft, lowConfidenceCount, candidates }));
        }

        if (!draft.hazard) {
            if (parsed.hazard) {
                draft.hazard = parsed.hazard;
                if (!draft.depth && parsed.depth) draft.depth = parsed.depth;
            }
            return advanceReport(cloneCtx(baseCtx, { draft }));
        }

        if (draft.hazard === 'waterlogging' && !draft.depth) {
            if (parsed.depth) {
                draft.depth = parsed.depth;
                return advanceReport(cloneCtx(baseCtx, { draft }));
            }
            // TODO(team-decision): Item 5 — confirm option (a) (proceed after 2 failed depth asks) vs option (b) ("skip" escape).
            const depthAttempts = (baseCtx.depthAttempts ?? 0) + 1;
            if (depthAttempts > 2) {
                return advanceReport(cloneCtx(baseCtx, { draft, depthAttempts }));
            }
            return {
                next: 'collectReport',
                say: { key: 'ask_depth' },
                ctx: cloneCtx(baseCtx, { draft, depthAttempts }),
                effects: [],
            };
        }

        return advanceReport(cloneCtx(baseCtx, { draft }));
    }

    if (state === 'readBack') {
        const draft = baseCtx.draft ?? {};
        const phrase = draft.hazard ? hazardPhrase(draft.hazard, draft.depth, baseCtx.lang) : '';
        return {
            next: 'awaitConfirm',
            say: {
                key: 'read_back',
                params: {
                    ...(draft.landmark ? { landmark: draft.landmark } : {}),
                    ...(phrase ? { hazard: phrase } : {}),
                    ...(draft.depth ? { depth: draft.depth } : {}),
                },
            },
            ctx: baseCtx,
            effects: [],
        };
    }

    if (state === 'awaitConfirm') {
        const draft = baseCtx.draft ?? {};

        if (parsed.intent === 'yes' && draft.landmark && draft.hazard) {
            const effects: Effect[] = [
                {
                    type: 'addReport',
                    landmark: draft.landmark,
                    hazard: draft.hazard,
                    ...(draft.depth ? { depth: draft.depth } : {}),
                },
            ];
            const nextCtx = cloneCtx(baseCtx, {
                callbackLandmark: draft.landmark,
                draft: undefined,
                yesNoUnclearCount: 0,
            });
            return {
                next: 'offerCallback',
                say: { key: 'offer_callback', params: { landmark: draft.landmark } },
                ctx: nextCtx,
                effects,
            };
        }

        if (parsed.intent === 'no') {
            return handleRejectOrRestart(baseCtx);
        }

        const yesNoUnclearCount = baseCtx.yesNoUnclearCount + 1;
        if (yesNoUnclearCount >= 2) {
            return handleRejectOrRestart(cloneCtx(baseCtx, { yesNoUnclearCount }));
        }

        const phrase = draft.hazard ? hazardPhrase(draft.hazard, draft.depth, baseCtx.lang) : '';
        return {
            next: 'awaitConfirm',
            say: {
                key: 'read_back',
                params: {
                    ...(draft.landmark ? { landmark: draft.landmark } : {}),
                    ...(phrase ? { hazard: phrase } : {}),
                },
            },
            ctx: cloneCtx(baseCtx, { yesNoUnclearCount }),
            effects: [],
        };
    }

    if (state === 'offerCallback') {
        const landmark = baseCtx.callbackLandmark ?? baseCtx.draft?.landmark ?? '';

        // TODO(team-decision): Item 3 — confirm closing phrase key (goodbye vs callback_prompt) and reportId association.
        if (parsed.intent === 'yes' && landmark) {
            return {
                next: 'goodbye',
                say: { key: 'callback_prompt', params: { landmark } },
                ctx: cloneCtx(baseCtx, { yesNoUnclearCount: 0 }),
                effects: [
                    { type: 'scheduleCallback', landmark },
                    { type: 'endCall' },
                ],
            };
        }

        if (parsed.intent === 'no') {
            return {
                next: 'goodbye',
                say: { key: 'goodbye' },
                ctx: baseCtx,
                effects: [{ type: 'endCall' }],
            };
        }

        const yesNoUnclearCount = baseCtx.yesNoUnclearCount + 1;
        if (yesNoUnclearCount >= 2) {
            return {
                next: 'goodbye',
                say: { key: 'goodbye' },
                ctx: cloneCtx(baseCtx, { yesNoUnclearCount }),
                effects: [{ type: 'endCall' }],
            };
        }

        return {
            next: 'offerCallback',
            say: { key: 'offer_callback', params: { landmark } },
            ctx: cloneCtx(baseCtx, { yesNoUnclearCount }),
            effects: [],
        };
    }

    if (state === 'collectRoute') {
        let start = baseCtx.start;
        let destination = baseCtx.destination;

        if (parsed.destination) {
            destination = parsed.destination;
        }
        const candidatePick =
            parsed.landmark &&
            (parsed.confidence >= LANDMARK_MIN_CONFIDENCE ||
                baseCtx.candidates?.includes(parsed.landmark));
        if (candidatePick && parsed.landmark) {
            if (!start) {
                start = parsed.landmark;
            } else if (!destination && parsed.landmark !== start) {
                destination = parsed.landmark;
            }
        }

        if ((!start || !destination) && parsed.candidates && parsed.candidates.length > 0) {
            const lowConfidenceCount = baseCtx.lowConfidenceCount + 1;
            if (lowConfidenceCount >= 3) {
                return {
                    next: 'goodbye',
                    say: { key: 'goodbye' },
                    ctx: cloneCtx(baseCtx, { lowConfidenceCount }),
                    effects: [{ type: 'endCall' }],
                };
            }
            return advanceRoute(
                cloneCtx(baseCtx, {
                    start,
                    destination,
                    candidates: parsed.candidates.slice(0, 3),
                    lowConfidenceCount,
                }),
                deps,
            );
        }

        return advanceRoute(
            cloneCtx(baseCtx, { start, destination, candidates: undefined, lowConfidenceCount: 0 }),
            deps,
        );
    }

    return {
        next: 'goodbye',
        say: { key: 'goodbye' },
        ctx: baseCtx,
        effects: [{ type: 'endCall' }],
    };
}
