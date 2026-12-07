#!/usr/bin/env node
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const kitDir = dirname(fileURLToPath(import.meta.url));
const RULE_LINE =
  '- **Explicit state machines**: model multi-stage or async lifecycles as discriminated unions (`{ status: \'...\' }`) carrying only stage-valid fields, with pure `transition(state, event)` reducers (`useMachine`/`useReducer`), monotonic request IDs, and exhaustive `switch` checks (`assertNever`/`satisfies never`).';

const { values: opts, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    'scripts-dir': { type: 'string', default: 'scripts' },
    'ui-dir': { type: 'string', default: 'src/ui' },
    'dry-run': { type: 'boolean', default: false },
    force: { type: 'boolean', default: false },
    'no-react': { type: 'boolean', default: false },
  },
});

const targetArg = positionals[0];
if (!targetArg) {
  console.error(
    'Usage: node install.mjs <target-repo> [--scripts-dir scripts] [--ui-dir src/ui] [--no-react] [--dry-run] [--force]'
  );
  process.exit(1);
}

const targetRepo = resolve(targetArg);
if (!existsSync(targetRepo)) {
  console.error(`Target directory does not exist: ${targetRepo}`);
  process.exit(1);
}

const plan = [
  {
    src: join(kitDir, 'lint-one-stage-value.mjs'),
    dest: join(targetRepo, opts['scripts-dir'], 'lint-one-stage-value.mjs'),
    label: 'ESLint rule (one-stage-value + no-exhaustive-deps-disable)',
  },
];

if (!opts['no-react']) {
  plan.push({
    src: join(kitDir, 'useMachine.ts'),
    dest: join(targetRepo, opts['ui-dir'], 'useMachine.ts'),
    label: 'Typed React/TS state-machine primitive (useMachine, assertNever, createRequestGate)',
  });
}

for (const item of plan) {
  const exists = existsSync(item.dest);
  if (exists && !opts.force) {
    console.log(`[skip] ${item.dest} already exists (pass --force to overwrite)`);
    continue;
  }
  if (opts['dry-run']) {
    console.log(`[dry-run] copy ${item.label} -> ${item.dest}`);
  } else {
    mkdirSync(dirname(item.dest), { recursive: true });
    copyFileSync(item.src, item.dest);
    console.log(`[installed] ${item.dest}`);
  }
}

const agentsPath = existsSync(join(targetRepo, 'AGENTS.md'))
  ? join(targetRepo, 'AGENTS.md')
  : existsSync(join(targetRepo, 'CLAUDE.md'))
    ? join(targetRepo, 'CLAUDE.md')
    : null;

if (agentsPath) {
  const current = readFileSync(agentsPath, 'utf8');
  if (current.includes('Explicit state machines')) {
    console.log(`[skip] ${agentsPath} already mentions explicit state machines`);
  } else if (opts['dry-run']) {
    console.log(`[dry-run] append 1-line state-machine rule to ${agentsPath}`);
  } else {
    const sep = current.endsWith('\n') ? '\n' : '\n\n';
    writeFileSync(agentsPath, `${current}${sep}${RULE_LINE}\n`);
    console.log(`[updated] appended 1-line rule to ${agentsPath}`);
  }
} else {
  console.log(`[note] No AGENTS.md or CLAUDE.md in ${targetRepo}. Add this line if you create one:\n  ${RULE_LINE}`);
}

const scriptsRel = `./${opts['scripts-dir'].replace(/^\.?\//, '')}/lint-one-stage-value.mjs`;
console.log(`
Next step: add this block to your ESLint flat config (eslint.config.mjs):

  import oneStageValue, { noExhaustiveDepsDisable } from '${scriptsRel}';

  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['**/*.test.{ts,tsx}'],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    plugins: {
      'state-machines': {
        rules: {
          'one-stage-value': oneStageValue,
          'no-exhaustive-deps-disable': noExhaustiveDepsDisable,
        },
      },
    },
    rules: {
      'state-machines/one-stage-value': ['error', { checkMultipleNullableStates: true }],
      'state-machines/no-exhaustive-deps-disable': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': [
        'error',
        { considerDefaultExhaustiveForUnions: false },
      ],
    },
  }
`);