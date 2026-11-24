# Handoff & Open Decisions for Tejas

## Team decisions needed before final UI integration

1. **Item 3 — Callback acceptance wording & `reportId`:** `callFlow.ts` currently emits `say: { key: 'callback_prompt', params: { landmark } }` with `effects: [{ type: 'scheduleCallback', landmark }, { type: 'endCall' }]` and transitions to `'goodbye'`. Confirm whether `say.key` should be `'goodbye'` (or a closing `'callback_accepted'` key) instead of `'callback_prompt'`, and confirm `UI` retains `reportId` for `scheduleCallback` (per `docs/INTEGRATION.md`) rather than extending `Effect` in `types.ts`.
2. **Item 4 — Final goodbye on route answers:** `callFlow.ts` currently returns `next: 'answered'` with `say: { key: 'answer', params: { text } }` and `effects: [{ type: 'endCall' }]` in one turn. Confirm **(a)** single-turn (UI plays `say` fully before honoring `endCall`) vs. **(b)** two-turn (`answered` with `effects: []`, then `goodbye` with `endCall`). Proposed default: **(a)**.
3. **Item 5 — Missing report depth policy:** `callFlow.ts` currently uses **(a)** (asks `ask_depth` up to twice on unrelated replies, then proceeds to `read_back` without depth). Confirm **(a)** vs. **(b)** (require depth or explicit `"skip"` / `"chhodo"` / `"છોડો"`). Proposed default: **(a)**.
4. **Item 6 — `freshness` cleared-report semantics:** Confirm whether `freshness(reports, landmarks, now)` should **exclude** cleared reports (counting landmarks with active hazards) or **include** them (counting situational coverage). Proposed default: **exclude** if used for active-hazard tracking, **include** if used for situational coverage.

## Demo Verification Checklist (Blocked: UI not yet available)

1. **Candidate selection:** Say `"Udhna"` during a report → UI shows `Udhna Darwaja` and `Udhna Station` → picking `Udhna Darwaja` retains previously collected hazard/depth and reads back `Udhna Darwaja`.
2. **Cross-language answers:** Report in Gujarati (`ઉધના દરવાજા પાસે પાણી ભરાયું છે ઘૂંટણ સુધી`), then ask a route question in Hindi and in English → each answer is in the question's language and `ctx.lang` updates on each turn.
3. **Second-caller confirmation:** Caller A logs a report (`unconfirmed`); Caller B (different `callerId`) logs the same landmark and hazard → status flips to `confirmed` and follow-up route answers reflect `confirmed`.
4. **Callbacks:** Confirm a report, accept callback → `scheduleCallback` fires with the landmark and the call ends without asking the callback question in the same call.
5. **Expiration:** Advance demo clock past 30 minutes (`EXPIRY_MS`) → landmark leaves `activeReports` and no longer populates `clearedVia` or `hazards`.
