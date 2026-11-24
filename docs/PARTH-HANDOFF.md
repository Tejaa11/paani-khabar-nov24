# Parth's remaining assignment

This checklist covers Parth's work only. Tejas's UI/integration and Mayank's datasets are separate responsibilities.

## Preparation completed with AI assistance

- Shared types inspected and preserved.
- Node, TypeScript, Vitest, and build configuration supplied on the infrastructure branch.
- Test discovery includes adjacent `src/**/*.test.ts` and `src/**/*.spec.ts` files.
- Required export ownership and shared-contract questions documented in [INTEGRATION.md](INTEGRATION.md).
- `parth-core` is initialized from the infrastructure handoff commit so the core work can use the same checks.

## Core work

Complete the required modules in this order, with adjacent Vitest tests:

1. `src/core/parser.ts`
2. `src/core/store.ts`
3. `src/core/route.ts`
4. `src/core/answer.ts`
5. `src/flow/callFlow.ts`

`src/core/noise.ts` and `src/core/freshness.ts` are optional.

AI assistance policy: AI-assisted implementation and testing are permitted in this repository. Human review is expected before merge, but AI may author, edit, rewrite, and generate implementations and tests in any file, including `src/core/`, `src/flow/`, and teammate-owned data files. There are no restricted files. Resolve the documented contract questions with Tejas before changing shared types.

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

Commit only your intended files after the checks pass, then push `parth-core`.

## After the code exists

- Run `npm test` and `npm run typecheck` to verify implementations and tests.
- Run `npm run build` and `npm run check:handoff`. The latter checks all owners' required files, so it can still fail when your own modules are complete but teammates' files are absent.
- Give Tejas the tested `parth-core` branch and help run the integrated demo. These checks depend on the code and cannot be completed in advance.
