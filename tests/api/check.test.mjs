/**
 * @file Exercises the release gate with and without a declaration in the PR.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compareApi, declaresBreak } from '../../scripts/check-api.mjs';

const entry = {
  props: {
    label: { type: ['string', 'number'], required: false, nullable: true },
    size: {
      type: ['string', 'integer'],
      enum: [2, '2', 'large'],
      required: false,
      nullable: false,
    },
    rows: { type: ['array'], required: false, nullable: true },
    labels: { type: ['object'], required: false, nullable: true },
    items: {
      type: ['array'],
      items: {
        type: ['object'],
        properties: {
          text: { type: ['string'], nullable: false, required: false },
        },
      },
    },
  },
  slots: ['body'],
  block: 'card',
  elements: ['title'],
  modifiers: ['wide'],
  hooks: ['--card-color'],
  dataAttributes: { 'data-size': ['small', 'large'] },
  behavior: 'emulsifyCard',
  events: { dispatches: ['emulsify:open'], handles: ['emulsify:close'] },
};
const original = {
  components: { card: entry },
  layouts: { grid: { slots: ['content'] } },
  experimental: { components: { preview: entry } },
  base: {
    tokens: ['--ff-body'],
    mixins: ['focus'],
    functions: ['space'],
    hooks: ['--focus-style'],
  },
};
const plain = 'refactor(card): update the card';
const footer =
  'docs: explain the change\n\nBREAKING CHANGE: Migrate existing cards.';
const header = 'refactor(card)!: update the card';

const removals = [
  ['component', (api) => delete api.components.card],
  ['layout', (api) => delete api.layouts.grid],
  ['token', (api) => api.base.tokens.pop()],
  ['base hook', (api) => api.base.hooks.pop()],
  ['mixin', (api) => api.base.mixins.pop()],
  ['function', (api) => api.base.functions.pop()],
  ['prop', (_, card) => delete card.props.label],
  [
    'renamed prop',
    (_, card) => {
      card.props.title = card.props.label;
      delete card.props.label;
    },
  ],
  ['narrower type', (_, card) => card.props.label.type.pop()],
  [
    'number narrowed to integer',
    (_, card) => {
      card.props.label.type = ['string', 'integer'];
    },
  ],
  [
    'lost null',
    (_, card) => {
      card.props.label.nullable = false;
    },
  ],
  ['removed numeric enum value', (_, card) => card.props.size.enum.shift()],
  [
    'restricted enum',
    (_, card) => {
      card.props.label.enum = ['only'];
    },
  ],
  [
    'newly required',
    (_, card) => {
      card.props.label.required = true;
    },
  ],
  [
    'new required prop',
    (_, card) => {
      card.props.url = { type: ['string'], required: true };
    },
  ],
  [
    'required nested field',
    (_, card) => {
      card.props.items.items.properties.text.required = true;
    },
  ],
  [
    'new constraints on array items',
    (_, card) => {
      card.props.rows.items = { type: ['string'], nullable: false };
    },
  ],
  [
    'first required object field',
    (_, card) => {
      card.props.labels.properties = {
        title: { type: ['string'], required: true },
      };
    },
  ],
  ['slot', (_, card) => card.slots.pop()],
  [
    'block rename',
    (_, card) => {
      card.block = 'tile';
    },
  ],
  ['element', (_, card) => card.elements.pop()],
  ['modifier', (_, card) => card.modifiers.pop()],
  ['component hook', (_, card) => card.hooks.pop()],
  ['data attribute', (_, card) => delete card.dataAttributes['data-size']],
  ['data value', (_, card) => card.dataAttributes['data-size'].pop()],
  ['behavior', (_, card) => delete card.behavior],
  ['dispatched event', (_, card) => card.events.dispatches.pop()],
  ['handled event', (_, card) => card.events.handles.pop()],
];

for (const [name, change] of removals) {
  test(`${name} requires a declaration in at least one PR commit`, () => {
    const next = structuredClone(original);
    change(next, next.components.card);
    assert.equal(compareApi(original, next, [plain]).passed, false);
    for (const message of [header, footer]) {
      const result = compareApi(original, next, [plain, message]);
      assert.equal(result.passed, true);
      assert.ok(result.breaking.length);
    }
  });
}

test('additions and wider inputs pass and appear in the report', () => {
  const next = structuredClone(original);
  next.layouts.row = { props: { columns: { required: true } } };
  const { props, dataAttributes } = next.components.card;
  props.note = { type: ['string'], required: false };
  props.size.type = ['number', 'string'];
  props.size.nullable = true;
  delete props.size.enum;
  props.label.type.push('array');
  props.label.items = { type: ['string'], nullable: false };
  props.labels.properties = { title: { type: ['string'], required: false } };
  dataAttributes['data-size'].push('medium');
  const result = compareApi(original, next);
  assert.equal(result.passed, true);
  for (const item of [
    'layouts.row',
    'props.note',
    'props.size.type',
    'props.size.nullable',
    'props.size.enum',
    'props.label.type',
    'medium',
  ]) {
    assert.ok(
      result.additions.some((line) => line.includes(item)),
      item,
    );
  }
});

test('experimental changes are listed separately, with no declaration required', () => {
  const next = structuredClone(original);
  delete next.experimental.components.preview;
  const result = compareApi(original, next);
  assert.equal(result.passed, true);
  assert.deepEqual(result.experimental, [
    'experimental.components.preview — removed',
  ]);
});

test('only conventional headers and breaking footers count', () => {
  for (const message of [
    'feat!: remove an option',
    header,
    footer,
    plain + '\n\nRefs: #1\nBREAKING-CHANGE: Removed label.',
  ]) {
    assert.ok(declaresBreak(message));
  }
  for (const message of [
    plain + '!',
    plain + '\n\n' + header,
    plain + '\n\nMention BREAKING CHANGE: here',
    plain + '\n\nBREAKING CHANGE: ',
    'Merge branch feature!',
  ]) {
    assert.ok(!declaresBreak(message));
  }
});
