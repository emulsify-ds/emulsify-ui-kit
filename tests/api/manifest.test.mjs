/**
 * @file Checks the API projection, including contracts beyond the summary index.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import {
  events,
  generateManifest,
  properties,
  serialize,
} from '../../scripts/api-manifest.mjs';
import { componentIndexPath } from '../../scripts/components-index.mjs';

test('reordering keys or sets does not change the record or merge distinct enum values', () => {
  const left = serialize({ z: true, a: { enum: [null, 2, '2', 2] } });
  assert.equal(left, serialize({ a: { enum: ['2', 2, null] }, z: true }));
  assert.deepEqual(JSON.parse(left).a.enum, ['2', 2, null]);
});

test('schema fields retain required and nullable independently, including nested list items', () => {
  const { list } = properties({
    required: ['list'],
    properties: {
      list: {
        type: ['array', 'null'],
        default: [],
        title: 'List',
        items: {
          oneOf: [
            { type: 'string' },
            {
              type: 'object',
              required: ['content'],
              properties: {
                content: { type: ['string', 'null'] },
                level: { enum: [1, 2] },
                children: { $ref: '#/properties/list' },
              },
            },
          ],
        },
      },
    },
  });
  assert.deepEqual(JSON.parse(serialize(list)), {
    required: true,
    nullable: true,
    type: ['array'],
    items: {
      type: ['object', 'string'],
      nullable: false,
      properties: {
        content: { type: ['string'], required: true, nullable: true },
        level: {
          type: ['number'],
          enum: [1, 2],
          required: false,
          nullable: false,
        },
        children: { $ref: '#/properties/list', required: false },
      },
    },
  });
});

test('only dispatched and handled kit events count, including events created in another window', () => {
  const source = `
    // Dispatch emulsify:example in project code.
    new CustomEvent('emulsify:unused');
    host.dispatchEvent(new win.CustomEvent('emulsify:send'));
    host.addEventListener('click', onClick);
    host.addEventListener('emulsify:receive', onMessage);
    host.removeEventListener('emulsify:removed', onMessage);
  `;
  assert.deepEqual(events(source, 'sample.js'), {
    dispatches: ['emulsify:send'],
    handles: ['emulsify:receive'],
  });
});

test('every indexed entry is in its maturity section with its public contract', () => {
  const api = JSON.parse(serialize(generateManifest()));
  const index = JSON.parse(readFileSync(componentIndexPath, 'utf8'));
  for (const group of ['components', 'layouts']) {
    for (const entry of index[group]) {
      if (entry.status === 'obsolete') continue;
      const experimental = entry.status === 'experimental';
      const contract = (experimental ? api.experimental : api)[group][
        entry.name
      ];
      assert.ok(contract, entry.name);
      assert.ok(!(experimental ? api : api.experimental)[group][entry.name]);
      assert.deepEqual(
        Object.keys(contract.props),
        entry.props.map((prop) => prop.name).sort(),
      );
      assert.deepEqual(
        contract.slots,
        entry.slots.map((slot) => slot.name).sort(),
      );
      assert.equal(contract.behavior, entry.behavior);
      assert.equal(contract.block, entry.styling.block);
      assert.deepEqual(
        contract.hooks,
        Object.keys(entry.styling.customProperties).sort(),
      );
      assert.deepEqual(contract.dataAttributes, entry.styling.dataAttributes);
    }
  }
  assert.deepEqual(api.components.cta.events, {
    dispatches: ['emulsify:busy', 'emulsify:toggle'],
    handles: ['emulsify:set-busy', 'emulsify:set-expanded'],
  });
  assert.ok(api.base.tokens.includes('--bw-focus'));
  assert.ok(api.base.hooks.includes('--focus-style'));
  assert.ok(api.base.skinHooks.air.includes('--glass-shadow'));
  assert.ok(api.base.mixins.includes('state-transition'));
  assert.ok(api.base.functions.includes('space'));
  assert.ok(!api.base.functions.includes('icon'));
});
