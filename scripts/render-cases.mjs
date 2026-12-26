/**
 * @file Exports the component snapshot inputs or compares a PHP render result.
 */

import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const [mode, cases, results] = process.argv.slice(2);
if (
  !(mode === 'export' && cases && !results) &&
  !(mode === 'compare' && cases && results)
) {
  console.error('Usage: npm run test:render-cases -- <cases.json>');
  console.error(
    '       npm run test:compare-render -- <cases.json> <results.json>',
  );
  process.exit(1);
}

const test = spawnSync(
  process.execPath,
  [
    '--experimental-vm-modules',
    'node_modules/jest/bin/jest.js',
    '--config',
    'config/jest.config.js',
    '--runInBand',
    '--runTestsByPath',
    'tests/markup/markup.test.js',
  ],
  {
    cwd: fileURLToPath(new URL('../', import.meta.url)),
    env: {
      ...process.env,
      EMULSIFY_RENDER_CASES_FILE: resolve(cases),
      EMULSIFY_RENDER_RESULTS_FILE: results ? resolve(results) : '',
    },
    stdio: 'inherit',
  },
);
if (test.error) throw test.error;
process.exitCode = test.status ?? 1;
