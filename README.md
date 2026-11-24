# Paani Khabar

**Voice-first flood reporting for India’s monsoon streets. Piloting in Surat, Gujarat.**

A delivery rider approaching Udhna Station wants to know how deep the water is and when someone last saw it. With Paani Khabar, one rider can report knee-deep water in Gujarati and the next can ask about the same stretch in Hindi or English. The answer tells them what someone saw, where they saw it, and how long ago.

**[Open the live demo](https://paani-khabar.vercel.app)** · [Watch the demo on YouTube](https://youtu.be/XmUjZhi779U) · [Run locally with Docker](#run-locally-with-docker) · [Build checks](https://github.com/Tejaa11/paani-khabar/actions/workflows/ci.yml)

[![The Surat demo showing Caller B’s Hindi route answer and Caller A’s unconfirmed Gujarati flood report at Udhna Station.](docs/images/surat-two-caller-demo.jpg)](https://paani-khabar.vercel.app)

*Caller A reported knee-deep water at Udhna Station in Gujarati. Caller B hears the same observation in Hindi, including its age and the fact that only one person reported it.*

## Try it with two callers

Use the same browser tab for both callers. The demo opens with three sample reports. You can speak, type, or use the suggested replies.

1. **Report in Gujarati.** Select **Caller A** and **Gujarati**, then start a call. Choose **Report flooding** or say “ઉધના સ્ટેશન પાસે ઘૂંટણ સુધી પાણી છે” (“There’s knee-deep water near Udhna Station”). Listen to the readback. Choose **Yes** to save it, then **Yes** again to accept a callback. The new report appears as **Unconfirmed**.
2. **Ask in Hindi.** Switch to **Caller B** and **Hindi**, start a call, and choose **Ask about a route**. The question is “उधना स्टेशन से सूरत रेलवे स्टेशन तक रास्ता कैसा है?” (“How is the route from Udhna Station to Surat Railway Station?”). Follow the line on the map and listen for the water depth and report age in the Hindi answer.
3. **See what changes after the rain.** Once the call ends, choose **Forward 20 min**. Caller A gets the agreed callback. Answer **No** to mark the report **Cleared**, or **Yes** to refresh its timestamp. Advance another 40 minutes without a new observation and the pin turns grey.

## From a report to a route answer

```mermaid
flowchart TD
    A["Caller A reports flooding in Gujarati"] --> B{"Does the readback match?"}
    B -->|No| C["Ask for the report again"]
    C --> B
    B -->|Yes| D["Save the observation and time"]
    D --> E["Check recent reports near the route"]
    F["Caller B asks about a route in Hindi"] --> E
    E -->|Recent hazard| G["Describe the hazard, age and confirmation status"]
    E -->|No recent observations| H["Explain that road conditions are unknown"]

    classDef caller fill:#e3f4eb,stroke:#376b59,color:#163e35
    classDef question fill:#fff2d9,stroke:#966322,color:#4b3519
    class A,F caller
    class B question
```

## How to read a report

| Status | What it tells a rider |
| --- | --- |
| 🟠 Unconfirmed | One caller reported the hazard and confirmed the readback. |
| 🔴 Confirmed | A second, distinct caller reported the same hazard at the same landmark. |
| 🟢 Cleared | On a follow-up call, the reporter said the hazard had cleared at that spot. |
| ⚪ Expired | The last observation is at least 30 minutes old. The pin stays on the map and the report drops out of route answers. |

**“No recent reports” means the current road condition is unknown.** The prototype checks for hazards within 1.5 km of the straight line between two landmarks. A clearance describes one place at one time. The line helps explain which reports were considered.

## Run locally with Docker

Run this command from the repository root.

```sh
docker compose up --build
```

Open [localhost:3000](http://localhost:3000). Startup requires no API keys or environment file. For voice, allow microphone access in a supported browser such as Chrome. Speech recognition and map tiles may need internet access. Typed replies remain available if the microphone or speech service is unavailable.

## How the prototype works

The browser simulates both ends of the call. A local parser matches an utterance against names and aliases for **12 Surat landmarks**. After readback and confirmation, it stores the landmark, hazard, depth when available, and timestamp as structured facts. A route question can then draw on those facts in the next caller’s language. Reports persist in the current browser profile. A fresh private window starts a separate demo.

The interface uses React, TypeScript and Leaflet. For development with **Node.js 24**, run `npm ci` and `npm run dev`. Run `npm test` for the Vitest suite and `npm run build` for the type check and production bundle.

## Team

| Contributor | Contribution |
| --- | --- |
| Tejas | Call interface, browser voice, map, shared types, Docker setup and integration |
| Parth | Multilingual parser, call flow, report storage, route matching, answers and core tests |
| Mayank | Surat landmark locations, canonical names and multilingual aliases |
