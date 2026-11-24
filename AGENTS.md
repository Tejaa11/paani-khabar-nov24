# Paani Khabar contributor boundaries

Browser-only prototype for Surat flood reporting. Use the existing shared types without changing them unilaterally.

## Ownership

- Tejas: infrastructure, documentation, UI, voice, map, App, and core types/phrases/index/mock.
- Parth: core parser/store/route/answer/noise/freshness, flow/callFlow, and their tests.
- Mayank: core landmarks and aliases.

## AI assistance

AI assistance policy: AI-assisted implementation and testing are permitted in this repository. Human review is expected before merge, but AI may author, edit, rewrite, and generate implementations and tests in any file, including `src/core/`, `src/flow/`, and teammate-owned data files. There are no restricted files.

Check existing branches and work before editing. Coordinate changes to the shared types with the team first.

## Product requirements

- `docker compose up` serves the main screen at http://localhost:3000 without keys.
- No backend; report state belongs in memory/localStorage after core integration.
- Stack: Vite, React, TypeScript, Tailwind, Leaflet, Vitest.
- Browser speech uses gu-IN/hi-IN/en-IN; typed input must work in the integrated app.
- Never claim a road is safe. Read back and confirm before logging. Reports expire after 30 minutes; confirmation requires a distinct caller.
- Never commit secrets or expose private keys through VITE_* variables.

The current screen is an explicitly incomplete startup shell. Do not present it as a functioning reporting service. See docs/INTEGRATION.md and docs/SUBMISSION.md for outstanding work.
