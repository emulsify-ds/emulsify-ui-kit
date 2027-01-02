/**
 * @file Verifies the shared Twig status symbols.
 */

import { createTwigTestRenderer } from '../helpers/twig.js';

const { compileTemplate } = createTwigTestRenderer();
const icon = compileTemplate(
  '{% import "@base/_status.twig" as statuses %}{{ statuses.icon(type) }}',
);

test.each([
  ['neutral', ''],
  ['info', 'circle-info'],
  ['success', 'circle-check'],
  ['warning', 'triangle-exclamation'],
  ['error', 'circle-exclamation'],
  ['unsupported', ''],
])('uses the shared symbol for %s', (type, name) => {
  expect(icon.render({ type })).toBe(name);
});
