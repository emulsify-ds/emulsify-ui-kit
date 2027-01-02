/**
 * @file Checks sidebar order and shared Docs pages in the built Storybook index.
 */

import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { sep } from 'node:path';
import { toId } from 'storybook/internal/csf';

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

for (const file of globSync('src/components/**/*.stories.jsx')) {
  const path = './' + file.split(sep).join('/');
  const twig = Object.values(entries).find(
    (entry) => entry.type === 'story' && entry.importPath === path.slice(0, -1),
  );
  assert.ok(twig, `Missing Twig story beside ${file}`);
  const react = entries[toId(twig.title, 'React')];
  assert.equal(react?.importPath, path, `Missing React story from ${file}`);
  assert.equal(react.title, twig.title);
  assert.ok(react.tags.includes('experimental'));
  const docs = entries[toId(twig.title, 'Docs')];
  assert.equal(docs?.importPath, twig.importPath);
  assert.ok(docs.storiesImports?.includes(path), `Add ${file} to ${docs.id}`);
}
