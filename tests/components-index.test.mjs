/**
 * @file Checks the published component index and its installation dependencies.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { test } from 'node:test';

import {
  componentIndexPath,
  generateComponentIndex,
} from '../scripts/components-index.mjs';
import { getComponentEntries } from './npm-package-policy.mjs';

const root = resolve(import.meta.dirname, '..');
const read = (file) => readFileSync(resolve(root, file), 'utf8');
const generated = generateComponentIndex(root);
const { components } = JSON.parse(generated);
const manifest = JSON.parse(read('system.emulsify.json'));

function missingDependencies(variant) {
  const entries = new Map(
    getComponentEntries(variant).map(({ directory, entry }) => [
      directory,
      entry,
    ]),
  );
  const directories = new Map(components.map(({ name, path }) => [name, path]));
  const issues = [];
  for (const { path, includes } of components) {
    const entry = entries.get(path);
    if (!entry) continue;
    for (const name of includes) {
      const target = entries.get(directories.get(name))?.name;
      if (!target || !entry.dependency?.includes(target)) {
        issues.push(
          `system.emulsify.json: ${entry.name} must depend on ${target ?? name}`,
        );
      }
    }
  }
  return issues;
}

test('the component index matches the source', () => {
  assert.ok(
    read(componentIndexPath) === generated,
    'Run npm run components:index to refresh the component index.',
  );
});

test('component template includes are declared as system dependencies', () => {
  const issues = manifest.variants.flatMap(missingDependencies);
  assert.equal(issues.length, 0, issues.join('\n'));
});

test('dependencies cover partials from another component directory', () => {
  const variant = structuredClone(manifest.variants[0]);
  const main = variant.components.find(
    ({ name }) => name === 'navigation/main',
  );
  main.dependency = [];
  assert.deepEqual(missingDependencies(variant), [
    'system.emulsify.json: navigation/main must depend on navigation/base',
  ]);
});
