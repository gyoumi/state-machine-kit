# Portable Explicit State Machine Kit

Drop-in enforcement + typed React/TS primitive for preventing implicit state machines in any TypeScript/React repository.

## Install into any TypeScript/React repo

```bash
node install.mjs /path/to/repo \
  --scripts-dir scripts \
  --ui-dir src/ui
```

Options:
- `--dry-run`: preview files and edits without writing.
- `--force`: overwrite existing `lint-one-stage-value.mjs` or `useMachine.ts`.
- `--no-react`: install only the ESLint rule (skip `useMachine.ts`).

## What it installs
1. `lint-one-stage-value.mjs`:
   - `one-stage-value`: blocks `>= 2` loose booleans, flat `stage`/`status`/`phase`/`state` + `>= 2` nullable/optional sibling fields, boolean + nullable `useState` pairs, and (with `{ checkMultipleNullableStates: true }`) `>= 2` nullable `useState` hooks in one scope.
   - `no-exhaustive-deps-disable`: blocks `eslint-disable` comments targeting `react-hooks/exhaustive-deps`.
2. `useMachine.ts`: `TaggedState`, `useMachine`, `assertNever`, and `createRequestGate`.
3. Prints the exact ESLint flat-config snippet (including `@typescript-eslint/switch-exhaustiveness-check`) and appends the 1-line cue to `AGENTS.md`/`CLAUDE.md` if present.