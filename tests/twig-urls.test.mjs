/**
 * @file Exercises the Twig URL contract against valid and invalid templates.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { checkTwigUrls } from './twig-urls.mjs';

const cases = JSON.parse(
  readFileSync(new URL('./fixtures/twig-urls.json', import.meta.url), 'utf8'),
);
for (const {
  name,
  source,
  file = 'src/components/example/example.twig',
  issues,
} of cases) {
  test(`URL contract: ${name}`, () => {
    const actual = [];
    checkTwigUrls(source, file, (issue) => actual.push(issue));
    assert.deepEqual(actual, issues);
  });
}
