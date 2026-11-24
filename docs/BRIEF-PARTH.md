# Paani Khabar - Prototype Brief for Parth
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

## 6. Parth: role and tasks
Parth writes and tests five core modules: the parser, report store, route matching, spoken answers and call flow.
Mayank supplies the landmark coordinates and aliases. Tejas connects your exports to the interface.
The optional noise and freshness helpers come after the five core modules.
Rules for Parth's files
Write these files yourself. TypeScript. Put a Vitest test file next to each file. Commit from your own GitHub
account after each file, with tests passing. Work on branch parth-core.
Codex's role here is tutor and reviewer only. It may explain an idea, review code you paste, list bugs and
missing edge cases, suggest test cases in plain English, and explain errors. It must NOT write or rewrite
parser.ts, store.ts, route.ts, answer.ts, noise.ts, freshness.ts or callFlow.ts.
Never use the words safe, surakshit or the Gujarati equivalent in any answer string. A test must loop over all
answers and fail if one appears.
Start with Tejas's shared types and the two Udhna test cases while Mayank finishes the full dataset.
Order of work: complete P1 to P4 first, then build the call flow in P5.

### P1. src/core/parser.ts and its tests
Exports: levenshtein(a, b), matchLandmark(text), parseTranscript(text, langHint?).
Normalise: lowercase, strip punctuation, collapse spaces. Keep Gujarati and Devanagari characters.
Language: count characters in the Gujarati block (U+0A80 to U+0AFF) and the Devanagari block (U+0900 to
U+097F). If neither, check Roman keyword lists (Hindi: hai, nahi, bhara, kya. Gujarati: chhe, nathi, shu, kem).
Fall back to en. langHint breaks ties.
Intent: check yes/no lists first (short utterances). Then report if the text has a hazard or depth word. Then ask if
it has a question marker (safe, kya, route, jaana, a question mark). Otherwise other.
Keyword tables per language. Hazards: waterlogging (paani, pani, water, flooded, bhara), open_manhole
(manhole, gutter, khula), fallen_wire (taar, bijli, wire, current), blocked_drain (drain, nali, naali),
flooded_underpass (underpass, subway). Depth: ankle (takhne), knee (ghutne), waist (kamar), vehicle_stuck
(gaadi phasi). Add the Gujarati and Devanagari words you would actually say. Put them in plain objects so
they are easy to extend.
Import Mayank's ALIASES from src/core/aliases.ts. Use the two Udhna landmarks as your first test cases.
Parth owns scoring, ambiguity handling and parser tests. Mayank owns the spellings.
Landmark matching: slide a window of 1 to 3 words over the normalised text. Score each window against
every alias as 1 minus (distance / longer length). Keep the best score per landmark, sort, return the top 3.
confidence = best score. Drop only true filler words (near, ke paas, road). Keep gate, station and darwaja
because they tell landmarks apart.
If the top two scores are within 0.1, the match is ambiguous: lower the confidence and return both as
candidates.
Ask intent: the first landmark found is the start, the second is the destination (marker words to, tak, se, sudhi
may flip the order). If only one landmark is found, set it as destination and leave start empty (the flow will ask
for the start).
Parser test cases (write these as Vitest tests)
"Udhna station ke paas road paani se bhara hai, ghutne tak"
    -> intent report, language hi, landmark Udhna Station, hazard waterlogging, depth knee
"Udna station pe pani bhara hai kamar tak"
    -> landmark Udhna Station (typo handled), depth waist
Gujarati-script sentence about water near Udhna Darwaja
    -> language gu, landmark Udhna Darwaja
"is the road from Udhna Darwaja to Surat station safe"
    -> intent ask, start Udhna Darwaja, destination Surat Railway Station
"haan sahi hai" -> yes        "nahi galat" -> no        Gujarati "na" in script -> no
"Udhna" alone -> candidates [Udhna Station, Udhna Darwaja], confidence under 0.6
"blah blah" -> intent other, low confidence

### P2. src/core/store.ts (about 70 lines, about 45 min)
Exports: addReport, confirmReport, reconfirm, markCleared, statusOf, activeReports, allReports, seed, load,
save.
Freshness: a report is fresh if now minus max(lastConfirmedAt, clearedAt) is under 30 minutes. Do NOT store
status; compute it in statusOf.
statusOf: cleared if clearedAt is set and fresh; expired if not fresh; confirmed if callerIds has 2 or more distinct
ids; else unconfirmed.
The same caller confirming their own report does not count (callerIds stays unique).
addReport(input, now?): if an active report with the same landmark and hazard exists from a different caller,
treat it as a confirmation (add the callerId, update lastConfirmedAt) and return it. Do not create a duplicate.
seed(now): Udhna Darwaja knee 8 min old, Majura Gate waist 15 min old, Athwa Gate cleared 5 min old (use
two different callerIds on one of them so you can show a confirmed pin). load/save use localStorage inside
try/catch.
Tests: same caller twice stays unconfirmed; a second caller makes it confirmed; at 31 minutes it is expired;
reconfirm resets the timer.

### P3. src/core/route.ts (about 70 lines, about 45 min)
Exports: distPointToSegment(p, a, b) in kilometres, and routeFacts(start, end, reports, now?).
Convert latitude/longitude to kilometres around the start point: x = (lng - lng0) * cos(lat0) * 111.32, y = (lat -
lat0) * 110.57.
Point to segment distance: t = dot(p - a, b - a) / |b - a|^2, clamp t to the range 0 to 1, closest = a + t * (b - a),
distance = |p - closest|.
A report counts if distance is 1.5 km or less and it is fresh and not cleared. Look landmarks up with
getLandmark from Mayank (src/core/landmarks.ts).
Sort hazards by severity: fallen_wire and open_manhole first, then vehicle_stuck, waist, knee, ankle, then
newest first. ageMin = whole minutes since lastConfirmedAt. confirmed = statusOf is confirmed.
clearedVia: a fresh cleared report within 3 km of the line (the evidence needed to suggest an alternative).
noReports is true when no hazards were found.
Tests: a point on the line gives 0; a point past the end is measured to the end point; a report 1.6 km away does
not count.

### P4. src/core/answer.ts (about 70 lines, about 45 min). This is the cross-language feature.
Export: buildAnswer(facts, lang). The sentence is built from facts, never from stored text, so a Gujarati report
can be answered in Hindi or English.
Handle plurals per language: 1 person reported / 2 people reported.
If the top hazard is unconfirmed: "One caller reported ... (unconfirmed)". If confirmed: "Two people reported
knee-deep water near Udhna 12 minutes ago."
If noReports: "No recent reports on this route. I can't confirm it's clear."
If clearedVia exists: add " was reported clear minutes ago."
Keep every answer under 25 words. One hazard sentence plus at most one clause.
Write the Hindi in Devanagari and the Gujarati in Gujarati script yourself so the browser voices read them well.
A Roman Hindi sample: "Do logon ne Udhna ke paas ghutne tak paani bataya, 12 minute pehle."
Tests: every case in all three languages; a loop over every output that fails if it contains safe, the Devanagari
word for safe, or the Gujarati word for safe.

### P5. src/flow/callFlow.ts (about 100 lines, about 1h30)
Export: step(state, input, ctx, deps) -> FlowResult (types in section 4). It must be a PURE function: no speech,
no clock, no storage. It returns the next state, what to say (a PhraseKey with params), an updated ctx, and a
list of effects for the UI to execute.
greeting -> awaitIntent. awaitIntent: intent report -> collectReport, ask -> collectRoute, otherwise didnt_catch
and stay.
collectReport: merge landmark, hazard and depth into ctx.draft. If one is missing, say ask_landmark,
ask_hazard or ask_depth (exactly one question). When complete, say read_back with the three values and go
to awaitConfirm. If hazard is fallen_wire, say wire_warning first.
awaitConfirm: yes -> effect addReport, say thanks_logged, go to offerCallback. no -> clear the draft and go to
collectReport (once). Anything else increases yesNoUnclearCount; at 2 treat it as no.
offerCallback: say offer_callback. yes -> effect scheduleCallback. Then goodbye with effect endCall.
collectRoute: if there is no start, say ask_start. When start and destination exist, call deps.answerRoute and
say key answer with params { text }. Then go to answered and goodbye.
Low confidence (under 0.6) or no landmark: say didnt_catch and increase lowConfidenceCount. At 2, say
pick_candidate with the three candidates.
{ silence: true }: first time say silence_reprompt; second time goodbye with effect endCall.
Tests: happy-path report; happy-path ask; misheard twice leads to candidates; silence twice ends the call;
yes/no unclear twice is treated as no; fallen_wire puts wire_warning before read_back.
Optional extras if time allows (good extra hand-written lines, and they strengthen the demo)
src/core/noise.ts
 (about 40 lines): garble(text, seed) for a "simulated rain noise" toggle. Drop one word, swap
similar-sounding letters (for example dh to d, th to t) so "Udhna" becomes "Udna" or "Udan". Deterministic for
a given seed so the demo repeats. Tejas shows a clearly labelled "simulated noise" switch in the UI.
src/core/freshness.ts
 (about 25 lines): freshness(reports, landmarks, now) returns how many of the 12
landmarks have a fresh report (for the map's meter: "5 of 12").

## 7. How Parth should use Codex (as tutor and reviewer)
Good prompts to give Codex:
Read AGENTS.md and docs/BRIEF-PARTH.md. Explain how Levenshtein distance works and which edge
cases I should test for landmark matching in Gujarati, Hindi and English. Do not write the function.
Review src/core/store.ts. List bugs, missing edge cases and tests I should add. Do not rewrite it.
My Vitest test fails with this error: <paste>. Explain what it means. Do not fix my code for me.

## 8. Definition of done for Parth
parser, store, route, answer and callFlow written by hand, each with passing tests, each committed from
Parth's own account.
No answer string anywhere contains safe, surakshit or the Gujarati word for safe (tested).
Everything exported with the exact names in section 5, so Tejas can switch from mock.ts without changes.
Give Tejas the tested parth-core branch for integration after the landmark data lands. Help run the demo.

## 9. For reference: the AGENTS.md that Tejas puts in the repo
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
