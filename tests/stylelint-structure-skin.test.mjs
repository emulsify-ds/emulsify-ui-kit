/**
 * @file Exercises the stylesheet boundary through the kit's Stylelint config.
 */

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { test } from 'node:test';
import scss from 'postcss-scss';
import stylelint from 'stylelint';

const root = resolve(import.meta.dirname, '..');
const directory = 'src/components/fixture/';
const ruleName = 'emulsify/structure-skin';

async function check(code, filename) {
  const { results } = await stylelint.lint({
    code,
    codeFilename: resolve(root, filename),
    configFile: resolve(root, 'config/emulsify-core/stylelintrc.config.json'),
  });
  return results.flatMap(({ warnings }) =>
    warnings.filter(({ rule }) =>
      [ruleName, '--report-descriptionless-disables', 'color-no-hex'].includes(
        rule,
      ),
    ),
  );
}

test('structure keeps neutral resets, focus roles, and forced-colors rules', async () => {
  const warnings = await check(
    `
    .fixture {
      display: grid;
      color: inherit;
      background: Canvas;
      background-image: none;
      border: var(--bw-sm) solid currentColor;
      border-block-color: transparent ButtonText;
      outline-color: var(--clr-focus, currentColor);
      fill: currentColor;
      font: inherit;
      text-decoration: none;

      @media (forced-colors: active) {
        color: AccentColorText;
        border-radius: 0;
        text-decoration: underline;
      }
    }
  `,
    directory + '_fixture-structure.scss',
  );
  assert.deepEqual(warnings, []);
});

test('structure rejects design values and color-bearing shorthand', async () => {
  const declarations = [
    'color: var(--clr-body)',
    'background-image: linear-gradient(red, blue)',
    'border: 1px solid var(--clr-border)',
    'border-inline-end: 2px solid red',
    'border-inline-start-color: blue',
    'outline-color: var(--clr-focus, red)',
    'outline-color: var(--clr-focus-muted)',
    'fill: var(--clr-body)',
    'font-family: Inter',
    'font: 1rem serif',
    'font-size: 1rem',
    'font-weight: 700',
    'line-height: 1.5',
    'letter-spacing: 0.05em',
    'text-transform: uppercase',
    'text-decoration: underline',
    'box-shadow: 0 0 0 1px currentColor',
    'text-shadow: 0 1px currentColor',
    'border-start-start-radius: 4px',
    'filter: blur(2px)',
    'backdrop-filter: blur(2px)',
    '-webkit-mask-image: none',
    'transition-duration: 150ms',
    'animation-name: fade',
  ];
  const warnings = await check(
    `.fixture {\n${declarations.join(';\n')};\n}`,
    directory + '_fixture-structure.scss',
  );
  assert.equal(warnings.length, declarations.length);
  assert.ok(warnings.every(({ text }) => text.includes('design declaration')));
});

test('skin can paint, add spacing, and place decorative pseudo-elements', async () => {
  const warnings = await check(
    `
    .fixture {
      gap: 1rem;
      row-gap: 0.5rem;
      column-gap: 0.5rem;
      padding: 1rem;
      margin: 0.5rem;
      color: var(--clr-body);

      &:before,
      &::after {
        position: absolute;
        inset-inline-start: 0;
        z-index: 2;
        pointer-events: none;
        content: '';

        @media (forced-colors: active) {
          display: none;
        }
      }
    }
  `,
    directory + '_fixture-skin.scss',
  );
  assert.deepEqual(warnings, []);
});

test('skin rejects layout properties and mixed pseudo selector lists', async () => {
  const declarations = [
    'display: grid',
    'position: relative',
    'inset-block-start: 0',
    'top: 0',
    'z-index: 1',
    'float: left',
    'flex-direction: column',
    'align-items: start',
    'grid-template-columns: 1fr',
    'order: 1',
    'overflow-x: auto',
    'contain: layout',
    'container-type: inline-size',
    'visibility: hidden',
    'pointer-events: none',
  ];
  const warnings = await check(
    `
    .fixture, .fixture::before {\n${declarations.join(';\n')};\n}
    .fixture:has(.other::after) { display: block; }
  `,
    directory + '_fixture-skin.scss',
  );
  assert.equal(warnings.length, declarations.length + 1);
  assert.ok(warnings.every(({ text }) => text.includes('layout declaration')));
});

test('layout partials follow the same structure and skin boundary', async () => {
  const structure = await check(
    '.fixture { font-size: 1rem; }',
    'src/layout/fixture/_fixture-structure.scss',
  );
  const skin = await check(
    '.fixture { display: grid; }',
    'src/layout/fixture/_fixture-skin.scss',
  );
  assert.equal(structure.length, 1);
  assert.match(structure[0].text, /Move the design declaration/u);
  assert.equal(skin.length, 1);
  assert.match(skin[0].text, /Move the layout declaration/u);
});

test('skin helpers follow the skin boundary in packages and beside slots', async () => {
  for (const file of [
    'src/skins/classic/lib/_fixture-structure.scss',
    'src/base/skins/air/_fonts.scss',
    'src/components/navigation/base/skins/air/_fixture-structure.scss',
    'src/layout/container/skins/classic/_helper.scss',
  ]) {
    const warnings = await check(
      '.fixture { font-size: 1rem; display: grid; }',
      file,
    );
    assert.equal(warnings.length, 1, file);
    assert.match(warnings[0].text, /Move the layout declaration/u, file);
  }
});

test('skin modules remap color roles and keep the component ban on hex colors', async () => {
  for (const file of [
    'src/components/fixture/skins/classic/_fixture-skin.scss',
    'src/skins/classic/components/fixture/_fixture-skin.scss',
  ]) {
    const warnings = await check(
      '.fixture { --clr-body: red; --clr-link: var(--clr-primary); color: #123; }',
      file,
    );
    assert.deepEqual(
      warnings.map(({ rule }) => rule).sort(),
      ['color-no-hex', ruleName],
      file,
    );
    assert.match(
      warnings.find(({ rule }) => rule === ruleName).text,
      /skin roles only remap existing values/u,
      file,
    );
  }
});

test('both partials reject palette references and important declarations', async () => {
  const code = `
    @include example(var(--pal-brand-50));

    .fixture {
      --pal-local: Canvas;
      --local-ink: color-mix(in srgb, var(--pal-brand-50), Canvas);
      margin: 0 !important;
    }
  `;
  for (const layer of ['structure', 'skin']) {
    const warnings = await check(code, directory + `_fixture-${layer}.scss`);
    assert.equal(
      warnings.filter(({ text }) => text.includes('role tokens')).length,
      3,
    );
    assert.equal(
      warnings.filter(({ text }) => text.includes('!important')).length,
      1,
    );
  }
  assert.deepEqual(await check(code, directory + 'fixture.scss'), []);
});

test('only Icon can force inherited ink, and only in forced colors', async () => {
  const file = 'src/components/icon/_icon-structure.scss';
  const code = await readFile(resolve(root, file), 'utf8');
  assert.deepEqual(await check(code, file), []);

  // Core checks the file, selector, property and value. Guard the enclosing
  // media query here because the exception has no media condition option.
  const important = [];
  scss.parse(code).walkDecls((decl) => {
    if (!decl.important) return;
    const rule = decl.parent;
    const media = rule.parent;
    important.push([
      media.name,
      media.params,
      rule.selector,
      decl.prop,
      decl.value,
    ]);
  });
  assert.deepEqual(important, [
    ['media', '(forced-colors: active)', ':where(.icon)', 'color', 'inherit'],
  ]);

  const example = ':where(.icon) { color: inherit !important; }';
  for (const [source, path] of [
    [example, directory + '_fixture-structure.scss'],
    [example.replace('.icon', '.fixture'), file],
    [example.replace('color', 'fill'), file],
    [example.replace('inherit', 'CanvasText'), file],
  ]) {
    const warnings = await check(source, path);
    assert.ok(
      warnings.some(({ text }) => text.includes('!important')),
      source,
    );
  }
});

test('only the Base structure file can declare important outline and hiding rules', async () => {
  const code = `
    :focus-visible {
      outline: max(2px, var(--bw-focus, 2px)) solid var(--clr-focus, currentColor) !important;
    }

    .visually-hidden, .sr-only {
      position: absolute !important;
    }
  `;
  assert.deepEqual(await check(code, 'src/base/_base-structure.scss'), []);
  assert.equal(
    (await check(code, directory + '_base-structure.scss')).length,
    2,
  );
});

test('disabling the boundary requires a reason', async () => {
  const filename = directory + '_fixture-skin.scss';
  const code = (reason) => `
    .fixture {
      // stylelint-disable-next-line ${ruleName}${reason}
      display: block;
    }
  `;
  const warnings = await check(code(''), filename);
  assert.deepEqual(
    warnings.map(({ rule }) => rule),
    ['--report-descriptionless-disables'],
  );
  assert.deepEqual(
    await check(code(' -- Explain the verified exception.'), filename),
    [],
  );
});
