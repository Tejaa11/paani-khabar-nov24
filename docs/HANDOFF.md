# Handoff & Open Decisions for Tejas

## Team decisions needed before final UI integration

### Route closing — team decision required
Two options: (a) single turn: `say` contains answer + goodbye, then `endCall`; UI must play `say` fully before honoring `endCall`. (b) two turns: answer turn with no effect, then goodbye turn with `endCall`. The current implementation is (a). Tejas: confirm which form the UI expects.

### Depth policy — team decision required
The brief implies depth is required for waterlogging, but the current flow accepts a missing depth after two failed asks. Options: (a) keep current behavior, accept missing depth after two explicit asks and omit the depth phrase in readback; (b) require depth and add an explicit `"skip"` / `"chhodo"` / `"છોડો"` escape that advances without depth. Current implementation is (a). Tejas: confirm or choose (b).

### Freshness cleared-report semantics — team decision required
Two meanings for freshness: (a) "current knowledge about this landmark" — cleared reports count, because we know the hazard is gone; (b) "landmarks with active hazards" — cleared reports do not count, because the hazard no longer exists. Current implementation is (b). Tejas: confirm which the UI uses.

### Wire-warning sequence — Tejas to wire
States: `wire_warning` (`readBack`) → `read_back` (`awaitConfirm`) → `awaitConfirm`. UI must wait for speech-synthesis completion on the warning and readback turns before advancing. Do not accept caller input during `wire_warning` or `read_back`. Sequence acceptance test in `callFlow.test.ts` drives this purely through `step`; the UI must reproduce the same transitions on speech completion events.

## Demo Verification Checklist (Blocked: UI not yet available)

1. **Candidate selection:** Say `"Udhna"` during a report → UI shows `Udhna Darwaja` and `Udhna Station` → picking `Udhna Darwaja` retains previously collected hazard/depth and reads back `Udhna Darwaja`.
2. **Cross-language answers:** Report in Gujarati (`ઉધના દરવાજા પાસે પાણી ભરાયું છે ઘૂંટણ સુધી`), then ask a route question in Hindi and in English → each answer is in the question's language and `ctx.lang` updates on each turn.
3. **Second-caller confirmation:** Caller A logs a report (`unconfirmed`); Caller B (different `callerId`) logs the same landmark and hazard → status flips to `confirmed` and follow-up route answers reflect `confirmed`.
4. **Callbacks:** Confirm a report, accept callback → `scheduleCallback` fires with the landmark and the call ends without asking the callback question in the same call.
5. **Expiration:** Advance demo clock past 30 minutes (`EXPIRY_MS`) → landmark leaves `activeReports` and no longer populates `clearedVia` or `hazards`.
