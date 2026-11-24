# Paani Khabar

Paani Khabar is a browser prototype for reporting flooded streets and asking about a route in Surat. A caller can report in Gujarati and another can hear the same facts in Hindi or English. The interface displays the landmark, age and confirmation status of each report. The data in this development preview is simulated.

## Run

```sh
docker compose up
```

Open http://localhost:3000 in Chrome. The app starts without a .env file or an API key. Speech recognition and map tiles may need a network connection. Typed input, sample reports and landmark markers work independently of those services.

For local development with Node 20.19+ or 22.12+:

```sh
npm ci
npm run dev
```

Run `npm test` for tests and `npm run build` for the type check and production bundle.

## Two-caller preview

1. Select Caller A and Gujarati. Start a call. Choose **Report flooding**, or speak/type the sample “ઉધના સ્ટેશન પાસે ઘૂંટણ સુધી પાણી છે”. Confirm the read-back with **Yes**. Accept the callback.
2. Select Caller B and Hindi. Start a call and choose **Ask about a route**. The preview draws the Udhna Station to Surat Railway Station corridor and speaks the age of the Gujarati report in Hindi.
3. After the call ends, select **Forward 20 min**. The callback opens for the original caller. Answer yes to refresh the report or no to mark it cleared. An original caller refreshing a report does not supply a second witness.
4. To try the expiry behaviour, advance another 40 minutes with the demo clock. The report turns grey and drops out of route answers.

The interim adapter recognises the two displayed sample actions in each language plus yes/no. Free-form interpretation, verified coverage of all 12 landmarks, and geographic route matching use the teammates' modules at merge time. The sample coordinates are illustrative. Queue and timestamp data use the simulated clock and persist in this browser profile. Transcripts last for the current call. A new private window starts a clean demo.

## Voice and data

The call language selects gu-IN, hi-IN or en-IN. Allow microphone access in Chrome on localhost or HTTPS. Installed voices depend on the device. Gujarati synthesis prefers a Gujarati voice and tries a Hindi voice if available. Typing or selecting a sample interrupts playback. The prototype uses browser speech services and a local parser adapter. A hosted LLM is optional in the project brief and has no implementation in this branch. No provider secret is placed in browser code.

## Team integration

| Owner | Files and handoff |
| --- | --- |
| Tejas | Shared types, temporary adapter, phrases, src/ui, src/voice, src/map, App, Docker and integration |
| Parth | Parser, store, route facts, answers and pure call flow, with their tests |
| Mayank | Canonical landmarks and coordinates, lookup and multilingual aliases |

The shared contract is in `src/core/types.ts`. The UI imports domain functions through `src/core/index.ts`. On integration, replace the mock domain exports with the corresponding real modules, remove preview-only samples and labels, and use a separate storage namespace from these fixtures. Source language for a new report is recorded by the UI since the shared Report type contains only facts.

The three role briefs are under `docs/`. Run the full cross-language demo and a fresh-clone Compose startup before the final submission.
