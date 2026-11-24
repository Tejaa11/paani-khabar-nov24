# Parth's remaining assignment

This checklist covers Parth's work only. Tejas's UI/integration and Mayank's datasets are separate responsibilities.

## Preparation completed with AI assistance

- Shared types inspected and preserved.
- Node, TypeScript, Vitest, and build configuration supplied on the infrastructure branch.
- Test discovery includes adjacent `src/**/*.test.ts` and `src/**/*.spec.ts` files.
- Required export ownership and shared-contract questions documented in [INTEGRATION.md](INTEGRATION.md).
- `parth-core` is initialized from the infrastructure handoff commit so the handwritten work can use the same checks. The inherited infrastructure commit is AI-assisted, not handwritten work.

## Your handwritten work

Complete the required modules in this order, with adjacent Vitest tests:

1. `src/core/parser.ts`
2. `src/core/store.ts`
3. `src/core/route.ts`
4. `src/core/answer.ts`
5. `src/flow/callFlow.ts`

`src/core/noise.ts` and `src/core/freshness.ts` are optional. Their implementations and tests also remain yours to write.

Use Mayank's actual aliases and landmarks. Coordinate unavailable data with Mayank; do not replace his handwritten aliases with generated data. Resolve the documented contract questions with Tejas before changing shared types.

## Working on your branch

If you already have uncommitted changes, preserve them before switching branches. From a clean checkout:

```sh
git fetch origin
git switch parth-core
npm ci
```

If the local branch does not exist, Git can track the uniquely named `origin/parth-core` branch automatically.

After each module and its tests are written:

```sh
npm test
npm run typecheck
```

Commit only your intended files from your own GitHub account after the checks pass, then push `parth-core`. Do not count inherited AI-assisted infrastructure as your handwritten contribution.

## After your code exists

- Request review of the implementations and failing tests. AI may explain bugs and suggest test cases in plain English; you make changes to protected implementations and tests yourself.
- Run `npm run build` and `npm run check:handoff`. The latter checks all owners' required files, so it can still fail when your own modules are complete but teammates' files are absent.
- Give Tejas the tested `parth-core` branch and help run the integrated demo. These checks depend on the code and cannot be completed in advance.

No further independent implementation task remains for AI within Parth's assignment at this stage. Handwritten code, handwritten tests, authentic commits, and the later review/handoff remain. Docker execution and full-app CI are separate infrastructure verification items, not handwritten tasks.
