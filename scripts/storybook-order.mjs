/**
 * @file Checks the sidebar group order in the built Storybook index.
 */

import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';

const index = new URL('../.out/index.json', import.meta.url);
const { entries } = JSON.parse(readFileSync(index, 'utf8'));
const roots = Object.values(entries).map(({ title }) => title.split('/')[0]);
const actual = [...new Set(roots)];
const expected = [
  'Welcome',
  'Guides',
  'Base',
  'Layout',
  'Components',
  'Examples',
];

assert.deepEqual(actual, expected, 'Storybook sidebar roots are out of order');
const files = new Map();
for (const { importPath, type } of Object.values(entries)) {
  if (!files.has(importPath)) files.set(importPath, new Set());
  files.get(importPath).add(type);
}
for (const file of globSync('src/integrations/**/*.stories.js')) {
  assert.deepEqual(
    files.get('./' + file.replaceAll('\\', '/')),
    new Set(['story', 'docs']),
    `Expected a story and Docs for ${file}`,
  );
}
console.log(`Storybook sidebar order verified (${actual.join(', ')})`);

const tools = [
  'Guides/Colorway Builder',
  'Guides/Skin Builder',
  'Guides/Icon Browser',
];
const titles = Object.values(entries).map(({ title }) => title);
assert.deepEqual(
  [...new Set(titles.filter((title) => tools.includes(title)))],
  tools,
  'Order the two builders before Icon Browser',
);
