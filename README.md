# Paani Khabar

A browser prototype for multilingual flood reports in Surat, built for Scaler Build for Bharat, Round 2.

**Current status:** infrastructure and an honest startup screen only. The shared types are present; the handwritten core, landmark data, and complete UI have not landed. Calling, parsing, reports, callbacks, voice, and map features are not implemented on this branch. No fabricated reports or replacement core implementations are supplied.

## Run with Docker

Install and start Docker Desktop (Linux containers), then from a fresh clone:

```sh
docker compose up
```

Open http://localhost:3000. No API keys or `.env` file are needed. The first run downloads dependencies and builds the app. Stop with Ctrl+C, then `docker compose down`. After source changes, use `docker compose up --build`.

If Docker reports that its engine or named pipe is missing, start Docker Desktop and wait for the engine. If port 3000 is occupied, stop the existing service first.

## Local development

Use Node.js 24 and npm:

```sh
npm ci
npm run dev
```

Validation:

```sh
npm run typecheck
npm test
npm run build
npm run check:handoff
```

The handoff inventory intentionally exits with status 1 until required owner modules and Parth's adjacent tests exist. It is separate from CI's infrastructure checks: a green infrastructure build does **not** mean the hackathon prototype is complete. `npm run preview` serves the production build locally. Vitest discovers future adjacent owner tests without modifying them.

## Ownership and integration

| Owner | Responsibility |
| --- | --- |
| Tejas | UI, browser voice, map, integration, phrases, shared types, public exports, infrastructure and docs |
| Parth | Handwritten parser, store, route, answer, call flow; optional noise/freshness; their tests |
| Mayank | Landmark coordinates and handwritten aliases |

Read [AGENTS.md](AGENTS.md) before changes. Parth works on `parth-core` and commits his own code from his own account. This infrastructure contribution is AI-assisted and must not be counted as handwritten code. Shared types remain unchanged.

- [Integration handoff and unresolved contract questions](docs/INTEGRATION.md)
- [Parth's personal work and handoff checklist](docs/PARTH-HANDOFF.md)
- [Submission and demo checklist](docs/SUBMISSION.md)

## Browser and deployment notes

The eventual app will use browser speech recognition/synthesis with a typed fallback. Speech support and installed voices vary by browser; voice features may require network access even though application state stays in the browser. OpenStreetMap tiles also require network access. Use localhost during development and HTTPS for a hosted demo.

The app has no backend. Do not embed private keys in client code, `VITE_*` variables, or the Docker image. The optional LLM integration is not implemented. Do not display “using offline parser” until Parth's actual parser is connected.
