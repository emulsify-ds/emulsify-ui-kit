/**
 * @file Checks the sidebar group order in the built Storybook index.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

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
