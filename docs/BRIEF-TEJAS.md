# Paani Khabar - Prototype Brief for Tejas
Scaler Build for Bharat, Round 2. Deadline: 30 Nov, 11:59 pm. One submission only.
Tejas owns the interface and integration. Parth owns the core logic. Mayank owns the landmark data and aliases.

## 1. The project in one paragraph
Paani Khabar is a voice-first prototype of a phone-call service for flooded streets in the monsoon. People in Surat
(delivery riders, auto drivers, vendors, commuters) report a hazard by speaking, for example: "Udhna station ke
paas road paani se bhara hai, ghutne tak." The assistant understands the language, finds the landmark, reads it
back, and logs it. Another caller asks "Is the road from Udhna Darwaja to Surat station safe?" and hears one
sentence built from recent reports. Reports are stored as FACTS (landmark, hazard, depth, time), not as the
original words, so a report made in Gujarati can be answered in Hindi or English. This cross-language answer is
the headline feature of the demo.
The prototype runs fully in the browser. A left-hand phone screen has a Call button, a status chip (Listening,
Thinking, Speaking) and transcript bubbles. A right-hand Leaflet map shows report pins. A Caller A / Caller B
switch lets one person demo two callers. A "Fast-forward 20 min" button triggers the callback.

## 2. Submission requirements

- Publish the repository for submission. Judges start it with `docker compose up`.
- Show the main screen without secret keys. Key-dependent features may show a "key not set" message.
- The team writes about 300 or more lines of original hackathon code. Commit from each contributor's own account.
- Submit a public or unlisted YouTube demo of three minutes or less and a pitch deck PDF. A live HTTPS link is optional.
- Test from a fresh clone before the single final submission.

## 3. Behaviour spec
Call flow, step by step
1. Greeting: "Paani Khabar mein aapka swagat hai. Report karni hai ya rasta poochhna hai?"
2. Classify the answer as report or ask.
3. Report: extract landmark, hazard (waterlogging, flooded underpass, open manhole, fallen wire, blocked
drain) and depth (ankle, knee, waist, vehicle stuck). If one item is missing, ask exactly one short question.
4. Read back: "Udhna Station road, knee-deep water, sahi hai?" On no, restart the report once.
5. On yes, log it as unconfirmed and offer a callback. The callback (demo button "Fast-forward 20 min"): "Is
Udhna road still flooded? Say yes or no." Yes resets the report's timer. No marks it cleared.
6. Ask: extract start and destination. If the start is missing, ask where the caller is. Draw a straight line between
the two landmarks. A report counts if its landmark is within 1.5 km of that line and it is under 30 minutes old.
Reply in one spoken sentence with count and age.
7. End with "Dhyan se jaiye."
Trust rules (these are the product's identity)
The assistant never says a road is "safe" (nor surakshit nor the Gujarati equivalent). It says "no recent reports,
I can't confirm it's clear".
It suggests an alternative route only if that route has a "cleared" report from the last 30 minutes.
A report stays "unconfirmed" until a DIFFERENT caller confirms it, and the answer says so ("One caller
reported...").
Reports older than 30 minutes drop out of answers and turn grey on the map unless reconfirmed.
Never log silently. Always read back first.
Noise, accents, mixed languages and misheard input
Landmark matching is fuzzy, so "Udna" and "Udhana" and the Gujarati spelling all resolve to Udhna.
If confidence is below 0.6 or no landmark matches: say "Maaf kijiye, samajh nahi aaya. Landmark phir se
bolein." After two failures, offer the three closest landmarks by name and let the caller pick one.
Accept yes and no in any language (haan, ha, yes, sahi / na, nahi, no, galat, plus Devanagari and Gujarati
script). If unclear twice, treat as no.
After 6 seconds of silence, re-prompt once, then end the call politely.
If the caller speaks while the assistant is talking, stop speaking and listen.
A fallen live wire: first say "Door rahein, taar ko haath mat lagayein", then log it.
If speech recognition fails completely, show "Couldn't hear you. Type instead." and use the typed-input box.
The 12 landmarks (Surat)
Udhna Station, Udhna Darwaja, Surat Railway Station, Majura Gate, Athwa Gate, Ring Road, Varachha, Adajan,
Katargam, Piplod, Sarthana, Sachin GIDC. Seed reports at start: Udhna Darwaja (waterlogging, knee, 8 min old),
Majura Gate (waterlogging, waist, 15 min old), Athwa Gate (cleared, 5 min old).

## 4. Shared contract: src/core/types.ts
Tejas publishes this file first. Tell Parth and Mayank before changing the shared types.

```ts
// src/core/types.ts  (shared contract for Tejas, Parth and Mayank)

export type Lang = "gu" | "hi" | "en";

export type Intent = "report" | "ask" | "yes" | "no" | "other";

export type Hazard =
  | "waterlogging" | "flooded_underpass" | "open_manhole"
  | "fallen_wire" | "blocked_drain";

export type Depth = "ankle" | "knee" | "waist" | "vehicle_stuck";

export interface Parsed {
  intent: Intent;
  language: Lang;
  landmark?: string;        // canonical landmark name
  destination?: string;     // for "ask": the end of the route
  hazard?: Hazard;
  depth?: Depth;
  confidence: number;       // 0 to 1
  candidates?: string[];    // up to 3 closest landmark names when unsure
}

export interface Landmark { name: string; lat: number; lng: number; }

export interface Report {
  id: string;
  landmark: string;
  hazard: Hazard;
  depth?: Depth;
  callerIds: string[];      // distinct callers who reported or confirmed
  createdAt: number;        // ms since epoch
  lastConfirmedAt: number;  // ms since epoch
  clearedAt?: number;       // set when a callback answer was "no"
}

export type Status = "unconfirmed" | "confirmed" | "cleared" | "expired";

export interface HazardFact {
  landmark: string; hazard: Hazard; depth?: Depth;
  ageMin: number; confirmed: boolean;
}

export interface RouteFacts {
  hazards: HazardFact[];                              // sorted by severity, then newest
  clearedVia?: { landmark: string; ageMin: number };  // evidence for an alternative
  noReports: boolean;
}
// ---- call flow ----

export type FlowStateName =
  | "greeting" | "awaitIntent" | "collectReport" | "readBack" | "awaitConfirm"
  | "offerCallback" | "collectRoute" | "answered" | "goodbye";

export type PhraseKey =
  | "greeting" | "didnt_catch" | "ask_landmark" | "ask_hazard" | "ask_depth"
  | "read_back" | "thanks_logged" | "offer_callback" | "callback_prompt"
  | "ask_start" | "ask_destination" | "pick_candidate" | "silence_reprompt"
  | "wire_warning" | "answer" | "goodbye";

export interface Say { key: PhraseKey; params?: Record<string, string | number>; }

export interface FlowCtx {
  callerId: string; lang: Lang;
  draft?: { landmark?: string; hazard?: Hazard; depth?: Depth };
  start?: string; destination?: string;
  lowConfidenceCount: number; yesNoUnclearCount: number; silenceCount: number;
}

export type FlowInput = Parsed | { silence: true };

export type Effect =
  | { type: "addReport"; landmark: string; hazard: Hazard; depth?: Depth }
  | { type: "scheduleCallback"; landmark: string }
  | { type: "endCall" };

export interface FlowDeps {
  answerRoute(start: string | undefined, destination: string, lang: Lang): string;
}

export interface FlowResult {
  next: FlowStateName; say: Say; ctx: FlowCtx; effects: Effect[];
}
```


## 5. Files, owners and exports

```text
// Shared exports and owners
src/core/landmarks.ts   [Mayank] LANDMARKS: Landmark[];  getLandmark(name): Landmark
src/core/aliases.ts     [Mayank] ALIASES: Record<string, string[]>   // landmark name -> spellings
src/core/parser.ts      [Parth]  levenshtein(a, b): number
                                 matchLandmark(text): { name: string; score: number }[]
                                 parseTranscript(text, langHint?): Parsed
src/core/store.ts       [Parth]  addReport(input, now?): Report
                                 confirmReport(id, callerId, now?): Report | undefined
                                 reconfirm(id, now?): void
                                 markCleared(id, now?): void
                                 statusOf(r, now?): Status
                                 activeReports(now?): Report[]
                                 allReports(): Report[]
                                 seed(now?): void;  load(): void;  save(): void
src/core/route.ts       [Parth]  distPointToSegment(p, a, b): number   // km
                                 routeFacts(start, end, reports, now?): RouteFacts
src/core/answer.ts      [Parth]  buildAnswer(facts, lang): string
src/flow/callFlow.ts    [Parth]  step(state, input, ctx, deps): FlowResult
src/core/phrases.ts     [Tejas]  phrase(key, lang, params?): string
src/core/index.ts       [Tejas]  re-exports everything above (the UI imports only from here)
src/core/mock.ts        [Tejas]  canned versions of Parth's exports until they are merged
Optional extras (see Parth's section): src/core/noise.ts, src/core/freshness.ts
```

Mayank supplies both datasets. Tejas uses the coordinates for map pins. Parth uses the same coordinates
for route matching and the aliases for parsing. Keep the export names and canonical landmark names stable.

## 6. Tejas: role and tasks
Tejas owns the repository and the glue: project setup, the shared contract, voice wrapper, screens, map, Docker,
README, integration and submission. Tejas also produces the demo video and pitch deck.
Parth writes the core logic. Mayank owns the coordinates, landmark lookup and multilingual aliases.
About AI help: check the "See all rules" page for what the organisers say about AI-assisted code. If AI help is
allowed for ordinary code, Codex can write the files in this section. If unsure, write them yourself (they are simple).
Parth writes his core modules and Mayank writes the aliases by hand (see section 7).
Order of work and acceptance criteria

### T1. Repo and scaffold (first 30 min)
Use the existing repo with Parth and Mayank. Use main, tejas-glue, parth-core and mayank-landmarks.
Vite + React + TypeScript + Tailwind + Vitest. Add .gitignore (node_modules, dist, .env) and .env.example
containing only: LLM_API_KEY= (optional).
Add AGENTS.md and the three role briefs under docs/ (BRIEF-TEJAS, BRIEF-PARTH and BRIEF-MAYANK).
Done when: `npm run dev` shows a page and `npm test` runs.

### T2. Shared types, phrases and mocks
Commit src/core/types.ts from section 4 first and share it with both teammates.
Use Mayank's LANDMARKS and getLandmark exports for the map. He checks the coordinates for all 12 pins
and identifies the Ring Road junction. While he works, build the voice UI and phrases against mocks.
On handoff, use the canonical names from his files for pins and seed reports.
phrases.ts: phrase(key, lang, params) returning the spoken line for every PhraseKey in gu, hi and en. Hindi in
Devanagari and Gujarati in Gujarati script so the browser voices read them correctly. For key "answer", return
params.text unchanged. For "pick_candidate", params hold the candidate names to read out.
mock.ts: canned versions of every Parth export (see section 5) so the UI works before his files land. index.ts
re-exports from mock.ts at first; switch it to the real files at merge time.
Done when: the UI can import everything from src/core/index.ts.

### T3. Voice layer: src/voice/speech.ts
listen(lang): uses window.SpeechRecognition or webkitSpeechRecognition with lang gu-IN, hi-IN or en-IN.
Returns { transcript, confidence }. Resolves with { silence: true } after 6 seconds of nothing.
speak(text, lang): uses speechSynthesis. Pick a voice whose lang matches; if no Gujarati voice exists, fall
back to Hindi and log which voices were found. Cancel any speech when the caller starts talking (barge-in).
Typed fallback: the same functions accept text from the input box instead of the microphone.
Check first which voices exist on the laptop that will record the demo. Chrome only; use http://localhost:3000
(the microphone works on localhost, not on plain http elsewhere).

### T4. Screens: src/ui and src/App.tsx
Phone panel: round Call button, status chip (Listening, Thinking, Speaking), transcript bubbles, typed-input
box.
Caller A / Caller B switch (sets callerId in FlowCtx). "Fast-forward 20 min" button runs the callback (see
below).
Understood card after each caller turn: language, landmark, hazard, depth, confidence.
On every answer show a badge: "Reported in Gujarati, answered in Hindi" (use the report language vs the
asker's language).
Driver loop: listen -> parseTranscript -> step(state, input, ctx, deps) -> execute effects -> speak
phrase(say.key, ctx.lang, say.params). Effects: addReport calls store.addReport; scheduleCallback queues
the callback; endCall hangs up. deps.answerRoute = (start, dest, lang) => buildAnswer(routeFacts(start, dest,
allReports(), now), lang).
Callback mini-call (not part of step): speak phrase("callback_prompt"), listen, parseTranscript. Intent yes ->
reconfirm(id). Intent no -> markCleared(id).
Mobile first. Large touch targets. Readable in sunlight.

### T5. Map: src/map
Leaflet centred on Surat with OpenStreetMap tiles. One pin per active report: red confirmed, orange
unconfirmed, green cleared, grey expired. Each pin labelled like "12 min ago". Colours come from
store.statusOf.
Landmarks with no recent report show a grey "?" marker, not green, because silence never means safe.
Optional: a freshness meter, "5 of 12 landmarks have a report under 30 minutes old" (uses Parth's freshness
function if it exists).

### T6. Docker and README
Dockerfile (Vite): node:20-alpine build stage runs npm ci and npm run build; nginx:alpine serves dist on port
80.
docker-compose.yml: one service, build: ., ports 3000:80.
README: what it is, `docker compose up`, open http://localhost:3000 in Chrome, no keys needed, how voice
vs typed input works, and the folder map.
Done when: `docker compose up` on a fresh clone shows the main screen.

### T7. Integration and submission checklist
Merge landmark data, then parth-core. Switch index.ts to real exports. Run npm test and npm run build.
Run the full demo path three times: Gujarati report (typed or spoken), Hindi or English question, unknown
road, misheard landmark.
Fresh-clone test: clone the public repo into a new folder, run `docker compose up`, check the main screen with
no .env.
Search the repo for any key or token before submitting. Confirm the repo is public.
Check the video link (unlisted or public, 3 minutes or less) and the deck PDF. Submit ONCE, well before 11:59
pm (aim for 9 pm).
What Tejas needs for integration
Mayank supplies LANDMARKS, getLandmark and ALIASES. Parth supplies the parser, store, route, answer
and call-flow exports in section 5, plus any completed optional helpers. Use mocks until the handoff.

## 7. AGENTS.md (copy this into the repo root, as plain text)
# Paani Khabar: voice-first flood reporting (hackathon prototype)
Browser prototype of a phone-call service. People in Surat speak flood reports and ask
whether a route has recent reports. Gujarati, Hindi, English, Hinglish. No backend.
Role briefs: docs/BRIEF-TEJAS.md, docs/BRIEF-PARTH.md and docs/BRIEF-MAYANK.md.
Use the shared contracts in sections 4 and 5 of the Tejas and Parth briefs.
## Hard rules
- `docker compose up` must start the app at http://localhost:3000 and show the main
  screen with NO API keys. An LLM is optional via LLM_API_KEY; without it show
  "LLM key not set, using offline parser". Never commit secrets.
- No backend. State lives in memory and is saved to localStorage.
- Speech: browser Web Speech API (gu-IN, hi-IN, en-IN) and speechSynthesis. A typed
  input box must always work as a fallback.
- Never say a road is "safe". Say "no recent reports". Reports older than 30 minutes
  expire. A report is "unconfirmed" until a different caller confirms it.
- Always read back landmark + hazard + depth and get yes/no before logging a report.
- Voice replies stay under 25 words.
- Stack: Vite, React, TypeScript, Tailwind, Leaflet (OpenStreetMap), Vitest.
## File ownership
- Tejas: repo, src/ui, src/voice, src/map, src/App.tsx, src/core/{types,phrases,index,mock}.ts,
  Dockerfile, docker-compose.yml and README.md
- Parth: parser, store, route, answer, noise, freshness, src/flow/callFlow.ts and their tests
- Mayank: src/core/landmarks.ts and src/core/aliases.ts
## Rule for the AI agent (Codex)
The hackathon requires roughly 300+ lines of code written by the team themselves.
Parth's modules and Mayank's aliases.ts are hand-written. Codex may review or explain them.
For those files, Codex may explain concepts and algorithms, review team members' code,
list bugs and missing edge cases, suggest test cases in plain English,
and explain compiler or test errors. The file owner writes the working
implementation.
For Tejas's files you may write code, but keep it small, readable and commented.

## 8. How to start a Codex session
Read AGENTS.md and docs/BRIEF-TEJAS.md. We are on task <T-number>. Implement only the files
that belong to Tejas for that task. Use the exports supplied by Parth and Mayank. Run
`npm test` and `npm run build` and fix errors. Keep the code small and commented. Commit
after each file with a clear message.
