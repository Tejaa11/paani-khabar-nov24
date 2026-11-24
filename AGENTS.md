# Paani Khabar

Browser-based Surat flood reporting in Gujarati, Hindi and English. Run with Docker Compose at localhost:3000 without credentials. Keep typed input available when browser speech fails. Store report facts locally. Read a report back before recording it. A second distinct caller can confirm it. Expire reports after 30 minutes. A lack of reports cannot establish that a road is clear.

## File ownership

- Tejas owns the shared contract, phrases, temporary mock adapter, public core exports, React UI, voice, map rendering, Docker, README and integration.
- Parth owns parser, report storage, route matching, route answers, call flow, their tests, and optional noise and freshness helpers.
- Mayank owns src/core/landmarks.ts and src/core/aliases.ts. Use his canonical spellings and coordinates when integrating.
- For Parth's modules and Mayank's alias data, provide review, explanations and test suggestions. The assigned teammate authors the implementation.
- Coordinate changes to src/core/types.ts with both teammates. UI modules use the src/core/index.ts entry point.

Read the corresponding files under docs/ for the role brief.
