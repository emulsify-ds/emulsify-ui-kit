/**
 * @file Checks style parity matching, diagnostics, and element identities.
 */

import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { compareCapture } from '../scripts/style-parity.mjs';
import {
  decodeCase,
  encodeCase,
  readCapture,
  saveCapture,
} from '../scripts/style-parity-archive.mjs';
import {
  caseKey,
  compileAllowlist,
  diffCase,
  elementKey,
  validateCapture,
} from '../scripts/style-parity-model.mjs';

const card = '/article[1].card';
const heading = `${card}/h2[1]`;
const story = 'components-teaser--teaser';
const viewport = '1280x800';
const variation = 'light';

function sample(styles, overrides = {}) {
  return {
    story,
    viewport,
    variation,
    states: { default: { [card]: styles } },
    ...overrides,
  };
}

function capture(...cases) {
  return { version: 1, cases };
}

test('element keys resolve repeated siblings, ancestry, and sorted classes', () => {
  const parent = elementKey('', 'article', 1, ['card']);
  assert.equal(parent, card);
  assert.equal(elementKey(parent, 'h2', 1, []), heading);
  assert.equal(
    elementKey(parent, 'span', 2, ['section', 'accent', 'section']),
    `${card}/span[2].accent.section`,
  );
  assert.notEqual(
    elementKey(parent, 'span', 2, []),
    elementKey(parent, 'span', 3, []),
  );
  assert.notEqual(
    elementKey(parent, 'span', 2, []),
    elementKey('', 'span', 2, []),
  );
  assert.notEqual(
    elementKey(parent, 'span', 2, ['section.accent']),
    elementKey(parent, 'span', 2, ['section', 'accent']),
  );
});

test('changing property order preserves computed style parity', () => {
  const light = sample({ color: 'rgb(0, 0, 0)', opacity: '1' });
  assert.deepEqual(
    diffCase(light, sample({ opacity: '1', color: 'rgb(0, 0, 0)' })),
    [],
  );
});

test('diff reports changed, missing, and added styles with their state', () => {
  const state = `focus-visible ${card}`;
  const before = sample({});
  before.states[state] = {
    [card]: {
      '::before content': '"1"',
      opacity: '1',
      'outline-offset': '2px',
    },
  };
  const after = sample({});
  after.states[state] = {
    [card]: {
      '::before content': '"2"',
      'outline-style': 'solid',
      opacity: '1',
    },
  };
  assert.deepEqual(
    diffCase(before, after),
    [
      ['::before content', '"1"', '"2"'],
      ['outline-offset', '2px', null],
      ['outline-style', null, 'solid'],
    ].map(([property, before, after]) => ({
      story,
      viewport,
      variation,
      state,
      element: card,
      property,
      before,
      after,
    })),
  );
});

test('diff reports changed coverage even when styles are empty', () => {
  const before = sample({});
  const after = sample({});
  after.states.default[heading] = {};
  after.states[`hover ${card}`] = { [card]: {} };
  const dark = sample({}, { variation: 'dark' });
  const changes = [...diffCase(dark, undefined), ...diffCase(before, after)];

  assert.deepEqual(
    changes.map(({ property, state, element, before, after }) => [
      property,
      state,
      element,
      before,
      after,
    ]),
    [
      ['@case', '(all states)', '(story root)', 'present', null],
      ['@element', 'default', heading, null, 'present'],
      ['@state', `hover ${card}`, '(story root)', null, 'present'],
    ],
  );
});

test('allow rules require all three patterns and preserve reasons', () => {
  const allow = compileAllowlist([
    {
      story: '^components-teaser--teaser$',
      element: String.raw`^/article\[1\]\.card$`,
      property: '^color$',
      reason: 'The sample brand supplies a new foreground.',
    },
    {
      story: '^components-cta--cta$',
      element: '.*',
      property: '^opacity$',
      reason: 'Only CTA opacity is scheduled to change.',
    },
    {
      story: '^components-teaser--teaser$',
      element: '/h2',
      property: '^opacity$',
      reason: 'Only the heading opacity is scheduled to change.',
    },
  ]);
  const changes = diffCase(
    sample({ color: 'red', opacity: '1' }),
    sample({ color: 'blue', opacity: '0.5' }),
    allow,
  );
  assert.deepEqual(
    changes.map(({ property, reason }) => [property, reason]),
    [
      ['color', 'The sample brand supplies a new foreground.'],
      ['opacity', undefined],
    ],
  );
});

test('invalid allow files and invalid or duplicate captures fail validation', () => {
  assert.throws(() => compileAllowlist({}), /must contain an array/);
  const rule = { story: '.*', element: '.*', property: '.*', reason: 'Test' };
  assert.throws(() => compileAllowlist([{ ...rule, reason: '' }]), /a reason/);
  assert.throws(
    () => compileAllowlist([{ ...rule, property: '[' }]),
    /invalid property pattern/,
  );
  assert.throws(
    () => compileAllowlist([{ ...rule, state: 'hover' }]),
    /needs story, element/,
  );
  assert.throws(
    () => validateCapture(capture()),
    /nonempty style parity capture/,
  );
  assert.throws(
    () => validateCapture(capture(sample({}), sample({}))),
    /Duplicate style parity case/,
  );
  assert.throws(
    () => validateCapture(capture(sample({}, { states: {} }))),
    /default state/,
  );
  assert.throws(
    () => validateCapture(capture(sample({ opacity: 1 }))),
    /Invalid style parity state/,
  );
});

test('older dark page captures still compare, and missing section cases still fail', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'emulsify-style-parity-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const file = join(directory, 'styles.json.gz');
  const page = sample({ color: 'black' }, { story: 'examples-home--home' });
  page.states.hover = { [card]: { color: 'blue' } };
  const oldDark = sample(
    { color: 'white' },
    { story: page.story, variation: 'dark' },
  );
  const section = sample(
    { color: 'white' },
    { story: 'examples-tags--highlight', variation: 'dark' },
  );
  const archive = async (entry) => ({
    key: caseKey(entry),
    archive: await encodeCase(entry),
  });
  await saveCapture(
    file,
    await Promise.all([page, oldDark, section].map(archive)),
  );
  const current = [await archive(page)];
  const [same, changed, missing] = await Array.fromAsync(
    compareCapture(file, current, []),
  );
  assert.deepEqual(same, []);
  assert.deepEqual(changed, diffCase(oldDark, sample({ color: 'black' })));
  assert.deepEqual(missing, diffCase(section, undefined));
});

test('the streamed capture is a lossless gzipped JSON document', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'emulsify-style-parity-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const file = join(directory, 'styles.json.gz');
  const cases = [
    sample({ '::before content': '"résumé"' }),
    sample({ opacity: '0.5' }, { variation: 'dark' }),
  ];
  const archives = await Promise.all(
    cases.map(async (entry) => ({ archive: await encodeCase(entry) })),
  );
  assert.deepEqual(await decodeCase(archives[0].archive), cases[0]);
  await saveCapture(file, archives);
  assert.deepEqual(
    JSON.parse(gunzipSync(await readFile(file))),
    capture(...cases),
  );
  assert.deepEqual(await Array.fromAsync(readCapture(file)), cases);
});
