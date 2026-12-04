/**
 * @file Checks that scaffolded components meet the contract after placeholders are replaced.
 */

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

const root = resolve(import.meta.dirname, '..');
const marker = 'TODO(scaffold): ';

function runNode(cwd, args, status = 0) {
  const env = { ...process.env };
  // Start a fresh test runner for the scratch project.
  delete env.NODE_TEST_CONTEXT;
  const result = spawnSync(process.execPath, args, {
    cwd,
    env,
    encoding: 'utf8',
  });
  assert.ifError(result.error);
  assert.equal(result.status, status, result.stdout + result.stderr);
  return result.stdout;
}

test('new components meet the contract after replacing scaffold placeholders', async (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'emulsify-scaffold-contract-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const path of [
    'src',
    'tests',
    'config',
    'scripts',
    'docs',
    'package.json',
    'project.emulsify.json',
    'system.emulsify.json',
  ]) {
    cpSync(join(root, path), join(cwd, path), { recursive: true });
  }
  symlinkSync(join(root, 'node_modules'), join(cwd, 'node_modules'), 'dir');

  const contract = [
    '--test',
    '--test-reporter=tap',
    'tests/contract.test.mjs',
    'tests/components-index.test.mjs',
  ];
  for (const flag of ['', '--section', '--behavior']) {
    const variant = flag.slice(2) || 'plain';
    await t.test(variant, () => {
      const component = `scaffold-${variant}`;
      runNode(cwd, [
        'scripts/new-component.mjs',
        component,
        ...(flag ? [flag] : []),
      ]);
      const componentDirectory = join(cwd, 'src/components', component);
      const files = new Set();
      for (const filename of readdirSync(componentDirectory)) {
        const path = join(componentDirectory, filename);
        const text = readFileSync(path, 'utf8');
        if (text.includes(marker)) files.add(filename);
      }
      assert.deepEqual(
        files,
        new Set([
          `${component}.component.yml`,
          `${component}.docs.js`,
          `${component}.twig`,
          ...(flag === '--behavior' ? [`${component}.js`] : []),
        ]),
      );

      const failures = runNode(cwd, contract, 1);
      assert.deepEqual(
        [...failures.matchAll(/^not ok \d+ - (.+)$/gm)].map(([, name]) => name),
        [`component contract: ${component}`],
        failures,
      );
      const reportedFiles = [
        ...failures.matchAll(
          /^\s+([^\s:]+): replace TODO\(scaffold\) placeholder text$/gm,
        ),
      ].map(([, filename]) => filename);
      assert.deepEqual(new Set(reportedFiles), files, failures);
      assert.match(failures, new RegExp(`actual: ${files.size}\\b`));

      for (const filename of files) {
        const path = join(componentDirectory, filename);
        const text = readFileSync(path, 'utf8').replaceAll(marker, '');
        writeFileSync(path, text);
      }
      runNode(cwd, ['scripts/components-index.mjs']);
      runNode(cwd, contract);
      runNode(cwd, [
        '--experimental-vm-modules',
        'node_modules/jest/bin/jest.js',
        '--config',
        'config/jest.config.js',
        '--runInBand',
        '--runTestsByPath',
        'tests/util/story-conventions.test.js',
        '--testNamePattern',
        `src/components/${component}/`,
      ]);
    });
  }
});
