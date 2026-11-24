import { describe, expect, it, vi } from 'vitest';
import { parseTranscript } from '../core/parser';
import type { FlowCtx, FlowDeps, Lang, Parsed } from '../core/types';
import { step } from './callFlow';

function makeCtx(over: Partial<FlowCtx> = {}): FlowCtx {
    return {
        callerId: 'caller-1',
        lang: 'en',
        lowConfidenceCount: 0,
        yesNoUnclearCount: 0,
        silenceCount: 0,
        ...over,
    };
}

function makeParsed(over: Partial<Parsed> = {}): Parsed {
    return {
        intent: 'other',
        language: 'en',
        confidence: 0.9,
        ...over,
    };
}

function makeDeps(answerText = 'Majura Gate: knee-deep water, 5 min ago, confirmed.'): FlowDeps {
    return {
        answerRoute: vi.fn((_start: string | undefined, _dest: string, _lang: Lang) => answerText),
    };
}

describe('callFlow — greeting and purity', () => {
    it('transitions from greeting to awaitIntent and ignores initial input', () => {
        const ctx = makeCtx();
        const deps = makeDeps();
        const res = step('greeting', makeParsed({ intent: 'report' }), ctx, deps);
        expect(res.next).toBe('awaitIntent');
        expect(res.say.key).toBe('greeting');
        expect(res.effects).toEqual([]);
    });

    it('does not mutate the input ctx across multiple turns', () => {
        const initial = makeCtx({ lang: 'en' });
        const snapshot = structuredClone(initial);
        const deps = makeDeps();

        const t1 = step('greeting', makeParsed(), initial, deps);
        const t2 = step(
            t1.next,
            makeParsed({ intent: 'report', language: 'hi', landmark: 'Udhna Station', hazard: 'waterlogging' }),
            t1.ctx,
            deps,
        );
        step(t2.next, makeParsed({ intent: 'other', language: 'hi' }), t2.ctx, deps);

        expect(initial).toEqual(snapshot);
    });
});

describe('callFlow — report flow', () => {
    it('does not emit addReport before confirmation and carries callbackLandmark', () => {
        const deps = makeDeps();
        const t1 = step('greeting', makeParsed(), makeCtx(), deps);
        const t2 = step(
            t1.next,
            makeParsed({
                intent: 'report',
                landmark: 'Udhna Darwaja',
                hazard: 'waterlogging',
                depth: 'knee',
            }),
            t1.ctx,
            deps,
        );
        expect(t2.next).toBe('awaitConfirm');
        expect(t2.say.key).toBe('read_back');
        expect(t2.effects).toEqual([]);

        const t3 = step(t2.next, makeParsed({ intent: 'yes' }), t2.ctx, deps);
        expect(t3.next).toBe('offerCallback');
        expect(t3.effects).toEqual([
            { type: 'addReport', landmark: 'Udhna Darwaja', hazard: 'waterlogging', depth: 'knee' },
        ]);

        const t4 = step(t3.next, makeParsed({ intent: 'yes' }), t3.ctx, deps);
        expect(t4.next).toBe('goodbye');
        expect(t4.say.key).toBe('goodbye');
        expect(t4.effects).toEqual([
            { type: 'scheduleCallback', landmark: 'Udhna Darwaja' },
            { type: 'endCall' },
        ]);
    });

    it('emits wire_warning then read_back before confirmation using real parser', () => {
        const deps = makeDeps();
        const t1 = step('greeting', parseTranscript('hello'), makeCtx(), deps);
        const t2 = step(t1.next, parseTranscript('Varachha pe wire gira hai'), t1.ctx, deps);
        expect(t2.next).toBe('readBack');
        expect(t2.say.key).toBe('wire_warning');
        expect(t2.say.params?.landmark).toBeUndefined();
        expect(t2.effects).toEqual([]);

        const t3 = step(t2.next, parseTranscript(''), t2.ctx, deps);
        expect(t3.next).toBe('awaitConfirm');
        expect(t3.say.key).toBe('read_back');
        expect(t3.say.params?.landmark).toBe('Varachha');
        expect(t3.say.params?.hazard).toBeTruthy();
        expect(t3.effects).toEqual([]);

        const t4 = step(t3.next, parseTranscript('haan'), t3.ctx, deps);
        expect(t4.effects).toEqual([{ type: 'addReport', landmark: 'Varachha', hazard: 'fallen_wire' }]);
    });

    it('proceeds after two unanswered depth prompts; flag for team review', () => {
        const deps = makeDeps();
        const t1 = step(
            'awaitIntent',
            parseTranscript('majura gate pe pani bhara hai'),
            makeCtx(),
            deps,
        );
        expect(t1.next).toBe('collectReport');
        expect(t1.say.key).toBe('ask_depth');

        const t2 = step(t1.next, parseTranscript('hmm'), t1.ctx, deps);
        expect(t2.next).toBe('collectReport');
        expect(t2.say.key).toBe('ask_depth');

        const t3 = step(t2.next, parseTranscript('hmm'), t2.ctx, deps);
        expect(t3.next).toBe('awaitConfirm');
        expect(t3.say.key).toBe('read_back');
        expect(t3.say.params?.depth).toBeUndefined();
        const hazardText = String(t3.say.params?.hazard ?? '').toLowerCase();
        expect(hazardText).toContain('waterlogging');
        expect(hazardText).not.toContain('knee');
        expect(hazardText).not.toContain('waist');
        expect(hazardText).not.toContain('ankle');
        expect(hazardText).not.toContain('vehicle');
    });

    it('switches language mid-call and persists it on ctx', () => {
        const deps = makeDeps();
        const t1 = step('greeting', makeParsed({ language: 'en' }), makeCtx({ lang: 'en' }), deps);
        const t2 = step(
            t1.next,
            makeParsed({ intent: 'report', language: 'hi', landmark: 'Piplod' }),
            t1.ctx,
            deps,
        );
        expect(t2.ctx.lang).toBe('hi');
        expect(t2.next).toBe('collectReport');
        expect(t2.say.key).toBe('ask_hazard');
    });

    it('allows restarting a rejected report once and ends on second rejection', () => {
        const deps = makeDeps();
        const t1 = step(
            'awaitIntent',
            makeParsed({ intent: 'report', landmark: 'Katargam', hazard: 'open_manhole' }),
            makeCtx(),
            deps,
        );
        const t2 = step(t1.next, makeParsed({ intent: 'no' }), t1.ctx, deps);
        expect(t2.next).toBe('collectReport');
        expect(t2.say.key).toBe('ask_landmark');

        const t3 = step(
            t2.next,
            makeParsed({ intent: 'report', landmark: 'Majura Gate' }),
            t2.ctx,
            deps,
        );
        const t4 = step(t3.next, makeParsed({ intent: 'report', hazard: 'blocked_drain' }), t3.ctx, deps);
        expect(t4.next).toBe('awaitConfirm');

        const t5 = step(t4.next, makeParsed({ intent: 'no' }), t4.ctx, deps);
        expect(t5.next).toBe('goodbye');
        expect(t5.effects).toEqual([{ type: 'endCall' }]);
    });

    it('recovers from real parser candidate list while retaining hazard and depth', () => {
        const deps = makeDeps();
        const t1 = step(
            'awaitIntent',
            parseTranscript('Udhna pe paani bhara hai ghutne tak'),
            makeCtx(),
            deps,
        );
        expect(t1.next).toBe('collectReport');
        expect(t1.say.key).toBe('pick_candidate');
        expect(t1.say.params?.options).toContain('Udhna Station');
        expect(t1.say.params?.options).toContain('Udhna Darwaja');

        const t2 = step(t1.next, parseTranscript('Udhna Station'), t1.ctx, deps);
        expect(t2.next).toBe('awaitConfirm');
        expect(t2.say.key).toBe('read_back');
        expect(t2.say.params?.landmark).toBe('Udhna Station');
        expect(t2.say.params?.depth).toBe('knee');

        // 3 consecutive landmark failures end the call
        const f1 = step('collectReport', makeParsed({ confidence: 0.3 }), makeCtx(), deps);
        const f2 = step(f1.next, makeParsed({ confidence: 0.3 }), f1.ctx, deps);
        const f3 = step(f2.next, makeParsed({ confidence: 0.3 }), f2.ctx, deps);
        expect(f3.next).toBe('goodbye');
        expect(f3.effects).toEqual([{ type: 'endCall' }]);
    });

    it('treats two unclear confirmations as rejection and handles multilingual yes/no', () => {
        const deps = makeDeps();
        const t1 = step(
            'awaitIntent',
            parseTranscript('Adajan pe open manhole hai'),
            makeCtx(),
            deps,
        );
        const u1 = step(t1.next, makeParsed({ intent: 'other', language: 'gu' }), t1.ctx, deps);
        expect(u1.next).toBe('awaitConfirm');
        const u2 = step(u1.next, makeParsed({ intent: 'other', language: 'gu' }), u1.ctx, deps);
        expect(u2.next).toBe('collectReport');
        expect(u2.ctx.lang).toBe('gu');

        // Confirm in Gujarati, reject callback in Hindi
        const c1 = step(
            'awaitConfirm',
            parseTranscript('હા'),
            makeCtx({ lang: 'gu', draft: { landmark: 'Piplod', hazard: 'open_manhole' } }),
            deps,
        );
        expect(c1.next).toBe('offerCallback');
        expect(c1.effects).toEqual([{ type: 'addReport', landmark: 'Piplod', hazard: 'open_manhole' }]);
        const c2 = step(c1.next, parseTranscript('नहीं'), c1.ctx, deps);
        expect(c2.next).toBe('goodbye');
        expect(c2.effects).toEqual([{ type: 'endCall' }]);
    });
});

describe('callFlow — route flow and silence', () => {
    it('recovers from ambiguous bare "Udhna" route start while preserving destination', () => {
        const deps = makeDeps('No recent reports. That does not confirm the road is clear.');
        const t1 = step(
            'awaitIntent',
            parseTranscript('is the road to Udhna station safe'),
            makeCtx(),
            deps,
        );
        expect(t1.next).toBe('collectRoute');
        expect(t1.say.key).toBe('ask_start');
        expect(t1.ctx.destination).toBe('Udhna Station');
        expect(t1.ctx.lang).toBe('en');
        expect(deps.answerRoute).not.toHaveBeenCalled();

        const t2 = step(t1.next, parseTranscript('Udhna', t1.ctx.lang), t1.ctx, deps);
        expect(t2.next).toBe('collectRoute');
        expect(t2.say.key).toBe('pick_candidate');
        expect(t2.say.params?.options).toContain('Udhna Station');
        expect(t2.say.params?.options).toContain('Udhna Darwaja');
        expect(t2.ctx.destination).toBe('Udhna Station');
        expect(t2.ctx.lang).toBe('en');
        expect(deps.answerRoute).not.toHaveBeenCalled();

        const p3 = parseTranscript('Udhna Darwaja', t2.ctx.lang);
        const t3 = step(t2.next, p3, t2.ctx, deps);
        expect(t3.next).toBe('answered');
        expect(t3.say.key).toBe('answer');
        expect(t3.effects).toEqual([{ type: 'endCall' }]);
        expect(t3.ctx.lang).toBe(p3.language);
        expect(deps.answerRoute).toHaveBeenCalledWith('Udhna Darwaja', 'Udhna Station', p3.language);
    });

    it('asks for start when destination-only route question arrives, then calls answerRoute', () => {
        const deps = makeDeps('No recent reports. That does not confirm the road is clear.');
        const t1 = step(
            'awaitIntent',
            parseTranscript('is the road to Udhna Station safe'),
            makeCtx(),
            deps,
        );
        expect(t1.next).toBe('collectRoute');
        expect(t1.say.key).toBe('ask_start');
        expect(t1.ctx.destination).toBe('Udhna Station');
        expect(deps.answerRoute).not.toHaveBeenCalled();

        const t2 = step(t1.next, parseTranscript('Majura Gate'), t1.ctx, deps);
        expect(t2.next).toBe('answered');
        expect(t2.say.key).toBe('answer');
        expect(t2.say.params?.text).toBeTruthy();
        expect(t2.effects).toEqual([{ type: 'endCall' }]);
        expect(deps.answerRoute).toHaveBeenCalledWith('Majura Gate', 'Udhna Station', 'en');
    });

    it('collects destination if missing and calls deps.answerRoute', () => {
        const deps = makeDeps('No recent reports. That does not confirm the road is clear.');
        const t1 = step(
            'awaitIntent',
            makeParsed({ intent: 'ask', landmark: 'Udhna Darwaja' }),
            makeCtx(),
            deps,
        );
        expect(t1.next).toBe('collectRoute');
        expect(t1.say.key).toBe('ask_destination');

        const t2 = step(
            t1.next,
            makeParsed({ intent: 'ask', landmark: 'Surat Railway Station', confidence: 0.95 }),
            t1.ctx,
            deps,
        );
        expect(t2.next).toBe('answered');
        expect(t2.say.key).toBe('answer');
        expect(t2.say.params?.text).toBeTruthy();
        expect(t2.effects).toEqual([{ type: 'endCall' }]);
        expect(deps.answerRoute).toHaveBeenCalledWith('Udhna Darwaja', 'Surat Railway Station', 'en');
    });

    it('re-prompts once on silence and ends call on second consecutive silence', () => {
        const deps = makeDeps();
        const t1 = step('awaitIntent', { silence: true }, makeCtx(), deps);
        expect(t1.next).toBe('awaitIntent');
        expect(t1.say.key).toBe('silence_reprompt');
        expect(t1.effects).toEqual([]);

        const t2 = step(t1.next, { silence: true }, t1.ctx, deps);
        expect(t2.next).toBe('goodbye');
        expect(t2.say.key).toBe('goodbye');
        expect(t2.effects).toEqual([{ type: 'endCall' }]);
    });
});
