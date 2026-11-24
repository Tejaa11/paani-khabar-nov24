# Paani Khabar

Paani Khabar is a browser prototype for reporting flooded streets and asking about a route in flood-prone Indian cities, starting with Surat. A caller can report in Gujarati and another can hear the same facts in Hindi or English. The interface displays the landmark, age and confirmation status of each report. Three seeded reports are supplied for the demo. New reports are saved in the current browser.

## Run

```sh
docker compose up --build
```

Open http://localhost:3000 in Chrome. The app starts without a .env file or an API key. Speech recognition and map tiles may need a network connection. Typed input, sample reports and landmark markers work independently of those services.

For local development with Node 24:

```sh
npm ci
npm run dev
```

Run `npm test` for tests and `npm run build` for the type check and production bundle.

## Two-caller demo

1. Select Caller A and Gujarati. Start a call. Choose **Report flooding**, or speak/type the sample “ઉધના સ્ટેશન પાસે ઘૂંટણ સુધી પાણી છે”. Confirm the read-back with **Yes**. Accept the callback.
2. Select Caller B and Hindi. Start a call and choose **Ask about a route**. The map shows the Udhna Station to Surat Railway Station corridor and speaks the age of the Gujarati report in Hindi.
3. After the call ends, select **Forward 20 min**. The callback opens for the original caller. Answer yes to refresh the report or no to mark it cleared. An original caller refreshing a report does not supply a second witness.
4. To try the expiry behaviour, advance another 40 minutes with the demo clock. The report turns grey and drops out of route answers.

The local parser accepts free-form reports and route questions about 12 Surat landmarks. The buttons send ordinary transcripts through the same parser as speech or typing. Route answers use reports less than 30 minutes old within 1.5 km of the straight segment between the endpoints. Queue and timestamp data use the simulated clock and persist in this browser profile. Transcripts last for the current call. A new private window starts a clean demo.

## Voice and data

The call language selects gu-IN, hi-IN or en-IN. Allow microphone access in Chrome on localhost or HTTPS. Installed voices depend on the device. Gujarati synthesis prefers a Gujarati voice and tries a Hindi voice if available. Typing or selecting a sample interrupts playback. The prototype uses browser speech services and a local parser. Speech and typing both feed the local parser.

## Team integration

| Owner | Files and handoff |
| --- | --- |
| Tejas | Shared types, core exports, phrases, src/ui, src/voice, src/map, App, Docker and integration |
| Parth | Parser, store, route facts, answers and pure call flow, with their tests |
| Mayank | Canonical landmarks and coordinates, lookup and multilingual aliases |

The shared contract is in `src/core/types.ts`. The UI imports domain functions through `src/core/index.ts`. Source language for a new report is recorded by the UI since the shared Report type contains only facts.

The three role briefs are under `docs/`. Run the full cross-language demo and a fresh-clone Compose startup before the final submission.
