/**
 * @file Enforces the Sass file and hook contract for the split components.
 */

import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import test from 'node:test';
import scss from 'postcss-scss';
import index from '../src/components/components.json' with { type: 'json' };
import pilot from './fixtures/split-components.json' with { type: 'json' };

const require = createRequire(import.meta.resolve('stylelint'));
// eslint-disable-next-line import/no-extraneous-dependencies -- Reuse Stylelint's own CSS property database.
const { all: cssProperties } = require('known-css-properties');
const propertyNames = new Set(cssProperties);
const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const layers = ['structure', 'skin'];

function isHookName(name, hook) {
  const prefix = `--${name}-`;
  if (!hook.startsWith(prefix)) return false;

  const parts = hook.slice(prefix.length).split('-');
  if (!parts.every((part) => /^[a-z][a-z0-9]*$/u.test(part))) return false;
  return parts.some((_, index) =>
    propertyNames.has(parts.slice(0, index + 1).join('-')),
  );
}

function checkPartial(path, layer, style, childHooks, errors) {
  const source = read(path);
  if (layer === 'skin' && !source.startsWith('// emulsify-skin: ')) {
    errors.push(`${path} needs its skin header on line one`);
  }
  const sheet = scss.parse(source);
  for (const node of sheet.nodes) {
    if (node.type === 'comment') continue;
    if (node.type === 'atrule') {
      if (['use', 'forward', 'mixin', 'function'].includes(node.name)) continue;
      if (node.name === 'include' && node.params === layer && node.nodes)
        continue;
    }
    if (node.type === 'decl' && node.prop.startsWith('$')) continue;
    errors.push(`${path} emits styles outside @include ${layer}`);
  }

  sheet.walkDecls((declaration) => {
    const { prop, parent } = declaration;
    if (!Object.hasOwn(style.customProperties, prop) || childHooks.has(prop)) {
      return;
    }
    if (
      path.endsWith('/_container-structure.scss') &&
      /^--content-width(?:-(?:full|wide|narrow))?$/u.test(prop) &&
      parent.type === 'rule' &&
      parent.selector === ':root'
    )
      return;
    errors.push(
      `${path} must read ${prop} with a fallback instead of declaring it`,
    );
  });
}

for (const name of pilot.components) {
  test(`${name} follows the structure and skin contract`, () => {
    const entry = [...index.components, ...index.layouts].find(
      (item) => item.name === name,
    );
    assert.ok(entry, `Missing component index entry for ${name}`);
    const { path, styling } = entry;
    const childHooks = new Set();
    for (const [hook, owner] of Object.entries(
      pilot.childHooks?.[name] ?? {},
    )) {
      const child = index.components.find((item) => item.name === owner);
      assert.ok(
        owner !== name &&
          hook.startsWith(`--${owner}-`) &&
          child &&
          Object.hasOwn(child.styling.customProperties, hook),
        `${name} must use a hook owned by the referenced component: ${hook}`,
      );
      childHooks.add(hook);
    }
    const sharedHooks = new Set();
    for (const [hook, owner] of Object.entries(
      pilot.sharedHooks?.[name] ?? {},
    )) {
      const other = index.components.find((item) => item.name === owner);
      assert.ok(
        owner !== name &&
          hook.startsWith(`--${owner}-`) &&
          Object.hasOwn(other?.styling.customProperties ?? {}, hook) &&
          Object.hasOwn(styling.customProperties, hook) &&
          other.styling.customPropertyLayers?.[hook] ===
            styling.customPropertyLayers?.[hook],
        `${name} must use the same layer as the owner of its shared hook: ${hook}`,
      );
      sharedHooks.add(hook);
    }
    const files = readdirSync(new URL(path + '/', root)).filter(
      (file) => file.endsWith('.scss') && !file.startsWith('sb-'),
    );
    const isLayout = entry.group === 'Layout';
    const entryPath = isLayout
      ? 'src/layout/layout.scss'
      : join(path, `${name}.scss`);
    const errors = [];
    const parts = new Set();
    for (const file of files.filter((name) => name.startsWith('_'))) {
      const match = /^_(.+)-(structure|skin)\.scss$/u.exec(file);
      if (match) {
        const [, stem, layer] = match;
        parts.add(stem);
        checkPartial(join(path, file), layer, styling, childHooks, errors);
      } else {
        const sheet = scss.parse(read(join(path, file)));
        if (
          sheet.nodes.some(
            (node) =>
              node.type !== 'comment' &&
              !(node.type === 'decl' && node.prop.startsWith('$')) &&
              !(
                node.type === 'atrule' &&
                ['use', 'forward', 'mixin', 'function'].includes(node.name)
              ),
          )
        ) {
          errors.push(`${file} emits CSS and needs a structure and skin pair`);
        }
      }
    }
    assert.ok(parts.has(name), `Missing ${name} partials`);
    const imports = layers.flatMap((layer) => {
      const partials = [...parts].sort().map((stem) => {
        assert.ok(
          files.includes(`_${stem}-${layer}.scss`),
          `Missing ${stem}-${layer}`,
        );
        return `'${isLayout ? 'container/' : ''}${stem}-${layer}'`;
      });
      if (isLayout) {
        partials.push(
          `'grid/grid-${layer}'`,
          `'placeholder/placeholder-${layer}'`,
        );
      }
      return partials;
    });

    const rules = scss.parse(read(entryPath)).nodes;
    assert.ok(
      rules.every((node) => node.type === 'atrule' && node.name === 'use'),
    );
    assert.deepEqual(
      rules.map((node) => node.params),
      imports,
      `${entryPath} must load the structure partials before the skin partials`,
    );

    for (const hook of Object.keys(styling.customProperties)) {
      if (!layers.includes(styling.customPropertyLayers?.[hook])) {
        errors.push(
          `${hook} needs a structure or skin layer in the Styling API`,
        );
      }
      if (
        !isHookName(name, hook) &&
        !pilot.legacyHooks[hook] &&
        !sharedHooks.has(hook)
      ) {
        errors.push(`${hook} must use --${name}-<property>[-<state>]`);
      }
    }
    assert.deepEqual(errors, []);
  });
}
