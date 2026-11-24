# Integration handoff

## Inspected baseline

At commit `5c7a5806e6c094525db48accf36482d9d9b5756f`, the remote exposed only `main`, containing `README.md` and `src/core/types.ts`. No owner implementations, tests, build setup, or UI were present. This branch adds infrastructure and a startup shell; it preserves the shared types exactly.

Source: the uploaded seven-page *Paani Khabar - Prototype Brief for Parth*. This document summarizes integration requirements; it does not replace the owner's full brief.

## Owner handoffs

1. Mayank supplies `src/core/landmarks.ts` (`LANDMARKS`, `getLandmark`) and `src/core/aliases.ts` (`ALIASES`). Preserve canonical names across data, parsing, storage, and map pins.
2. Parth supplies `parser.ts`, `store.ts`, `route.ts`, `answer.ts`, and `src/flow/callFlow.ts`, each with adjacent passing Vitest tests, from `parth-core`. Optional `noise.ts` and `freshness.ts` follow later.

AI assistance policy: AI-assisted implementation and testing are permitted in this repository. Human review is expected before merge, but AI may author, edit, rewrite, and generate implementations and tests in any file, including `src/core/`, `src/flow/`, and teammate-owned data files. There are no restricted files.
3. Tejas supplies `phrases.ts` and `core/index.ts`, then connects the UI through that public export file. Avoid a barrel exporting nonexistent modules. No runtime barrel or mock core is created on this infrastructure branch.
4. Tejas replaces the startup shell with the phone, caller switch, transcript, typed input, speech, map, and callback controls. Do not enable report submission until readback and explicit confirmation are wired.

## Wiring sequence after the modules land

- Load stored reports; agree on when seeding should run so reloads do not duplicate or refresh demo evidence.
- Feed final transcripts or typed input into `parseTranscript`; pass the result and caller context into the pure `step` function.
- Render its phrase through `phrase`, execute each returned effect once, and retain the returned context/state. The UI handles speech, clock, storage, and scheduling; the flow function must remain pure.
- Supply `answerRoute` by composing coordinate lookups, `routeFacts`, and `buildAnswer`. Let the owners settle signatures where the brief omits parameter types.
- Refresh Leaflet markers from `allReports` and `statusOf`; stale reports become grey. Use the same coordinates as route matching and retain OpenStreetMap attribution.
- Implement recognition languages gu-IN, hi-IN, en-IN, speech cancellation on interruption, six-second silence events, and an always-available typed fallback. Stop listeners/timers when calls end and components unmount.
- The demo clock must be shared by storage, route queries, marker status, and callback execution. Fast-forwarding only the UI would produce inconsistent freshness.

## Shared contract questions for the owners

Do not change `types.ts` without team coordination. The current contract and brief leave these decisions unresolved:

| Requirement | Gap to resolve |
| --- | --- |
| Restart a rejected report only once | `FlowCtx` has no restart counter. Parth and Tejas must agree how to retain that history. |
| Live-wire warning before readback | `FlowResult` exposes one `Say`; agree on progression to the subsequent readback without logging early. |
| Callback answer reconfirms or clears a report | No callback states or reconfirm/clear effects exist in `Effect`; agree on UI-owned callback orchestration and report ID association. |
| Callback scheduled for a landmark | `scheduleCallback` carries only a landmark; UI must retain the correct report ID and caller identity. |
| Candidate selection after repeated failures | Context has no candidate list; agree how the options persist and how selection re-enters the flow. |
| Greeting, answered, goodbye progression | Agree what causes transitions without a new user utterance; never fabricate a confirmation input. |
| Optional waterlogging depth | `callFlow.ts` asks `ask_depth` up to twice on unrelated replies, then proceeds to `read_back` without depth. |

## Verification gates

`npm run check:handoff` checks file presence only and intentionally fails on this baseline. It cannot certify exported signatures, behavior, or coverage.

Once the owners' changes are integrated, run typecheck, all tests, production build, and the submission demo checklist. Infrastructure CI must not be cited as passing tests for missing core functionality.
