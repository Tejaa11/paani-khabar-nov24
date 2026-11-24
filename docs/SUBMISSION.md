# Submission and demo checklist

The brief states a deadline of 30 November, 11:59 pm, and permits one submission. Confirm the event's timezone in the organizer portal before submitting. This branch is not submission-ready.

## Remaining work by owner

- [ ] Parth: handwrite and test the five required modules on `parth-core`; commit from his own GitHub account. Optional noise and freshness helpers can wait.
- [ ] Mayank: supply the 12 landmark coordinates and handwritten aliases.
- [ ] Tejas: integrate the core, phrases, voice, typed fallback, Leaflet map, caller switch, callbacks, and demo clock.
- [ ] Team: resolve the shared contract questions in INTEGRATION.md.
- [ ] Team: demonstrate roughly 300+ genuinely team-written lines and authentic commit history. Do not count this AI-assisted scaffold as handwritten code.

## Acceptance walkthrough after integration

- [ ] From a fresh clone with Docker running, `docker compose up` serves http://localhost:3000 with no keys and shows the functional main screen.
- [ ] All owner's tests, TypeScript checks, production build, and container smoke checks pass.
- [ ] Caller A reports in Gujarati; a later route question receives a Hindi or English answer generated from stored facts.
- [ ] Readback includes landmark, hazard, and depth; nothing is logged before yes. A rejected report restarts only once.
- [ ] Same-caller confirmation stays unconfirmed; a distinct caller confirms it.
- [ ] Reports older than 30 minutes leave route answers and become grey; reconfirmation refreshes time.
- [ ] Route matching uses the 1.5 km segment corridor; alternatives require recent cleared evidence.
- [ ] No response claims a road is safe. No-report responses explicitly cannot confirm it is clear. Replies stay under 25 words.
- [ ] Misheard and ambiguous landmarks, multilingual yes/no, two unclear replies, and repeated silence follow the brief.
- [ ] A fallen-wire warning precedes readback. Speaking over the assistant stops speech and resumes listening.
- [ ] Denied microphone access or failed recognition leaves typed input usable.
- [ ] Fast-forward 20 minutes triggers the offered callback; yes refreshes the report and no clears it.
- [ ] The three required seed reports, marker statuses, and Caller A / Caller B behavior are demonstrable without duplicate seeding.

## Suggested video outline (under three minutes)

1. 0:00-0:20: explain the Surat monsoon problem and introduce the phone/map interface.
2. 0:20-1:10: Caller A makes a Gujarati report, hears readback, and confirms; show its unconfirmed pin.
3. 1:10-1:50: Caller B asks in another language; show a facts-based answer, report age, and route corridor.
4. 1:50-2:20: demonstrate second-caller confirmation and the callback clearing or refreshing a report.
5. 2:20-2:50: show typed fallback, freshness, and the limitation that absence of reports does not confirm clear roads.

Rehearse with the actual implemented behavior. Do not record the startup shell as evidence of completed features.

## External submission tasks

- [ ] Verify repository visibility while signed out; the brief requires a public repository. Visibility has not been changed by this work.
- [ ] Record and upload the demo video (at most three minutes).
- [ ] Prepare and export the pitch deck as PDF.
- [ ] If supplying a live link, use HTTPS and check speech permissions and map attribution.
- [ ] Submit the repository, video, and pitch PDF once in the organizer portal after final review.
