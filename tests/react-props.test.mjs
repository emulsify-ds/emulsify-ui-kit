/** @file Checks React props and generated types against the sibling YAML. */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  declarations,
  reactComponents,
  reactProps,
} from '../scripts/react-props.mjs';

for (const { schema, types, component, prefix } of reactComponents()) {
  test(`${component} React prop types are current`, () => {
    assert.equal(
      readFileSync(types, 'utf8'),
      declarations(schema, prefix, component),
      'Run npm run react:types after changing a schema',
    );
  });
}

test('React names preserve the source keys for render fixtures', () => {
  const schema = {
    props: {
      required: ['sample__style'],
      properties: {
        sample__style: { type: 'string', enum: ['simple', 'full'] },
        sample__open_in_new_tab: { type: ['boolean', 'null'] },
        sample__additional_classes: {
          type: 'array',
          items: { type: 'string' },
        },
        sample__text: { type: 'string', contentMediaType: 'text/html' },
      },
    },
    slots: { sample__content: {}, sample__footer_content: {} },
  };
  assert.deepEqual(Object.fromEntries(reactProps(schema, 'sample')), {
    variant: 'sample__style',
    openInNewTab: 'sample__open_in_new_tab',
    className: 'sample__additional_classes',
    text: 'sample__text',
    children: 'sample__content',
    footerContent: 'sample__footer_content',
  });
  const types = declarations(schema, 'sample', 'Sample');
  assert.ok(types.includes('variant: "simple" | "full"'));
  assert.ok(types.includes('openInNewTab?: boolean | null'));
  assert.ok(types.includes('className?: string | Array<string>'));
  assert.ok(types.includes('text?: string | { __html: string }'));
  assert.ok(types.includes('children?: import("react").ReactNode'));
  schema.props.properties.sample__variant = { type: 'string' };
  assert.throws(() => reactProps(schema, 'sample'), /both map to variant/u);
});
