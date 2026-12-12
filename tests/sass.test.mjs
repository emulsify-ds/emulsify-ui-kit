/**
 * @file Runs the shared Sass API assertions and compilation checks.
 */

import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { createSkinImporter } from '@emulsify/core/skins';
import * as sass from 'sass';
import sassTrue from 'sass-true';
import tokens from '../src/base/tokens/tokens.json' with { type: 'json' };

const projectDir = join(import.meta.dirname, '..');
const loadPaths = [join(projectDir, 'src')];
const sassOptions = {
  loadPaths,
  importers: [createSkinImporter({ projectDir, skin: 'classic' })],
};

for (const suite of ['base.test.scss', 'base-unlayered.test.scss']) {
  sassTrue.runSass(
    { describe, it, sass },
    join(import.meta.dirname, suite),
    sassOptions,
  );
}

it('emits the full layer order once before the stylesheet rules', () => {
  const { css } = sass.compileString(
    "@use 'base'; @include base.structure { .probe { display: block; } }",
    sassOptions,
  );
  const order = [
    'platform',
    'tokens',
    'themes',
    'base.structure',
    'base.skin',
    'components.structure',
    'components.skin',
    'utilities',
  ];
  const declaration = `@layer ${order.map((name) => `emulsify.${name}`).join(', ')};`;
  assert.equal(css.split('\n')[0], declaration);
  assert.equal(css.split(declaration).length, 2);
});

it('defines every System color role before the named themes', () => {
  for (const layers of [true, false]) {
    const { css } = sass.compileString(
      `@use 'base/config' with ($layers: ${layers}); @use 'base/base';`,
      sassOptions,
    );
    const system = /:root\s*\{([^}]*--clr-scheme: light dark;[^}]+)\}/u.exec(
      css,
    );
    assert.ok(system);
    const names = new Set(
      [...system[1].matchAll(/(--clr-[a-z0-9-]+):/gu)].map((match) => match[1]),
    );
    for (const role of Object.keys(
      tokens.themeRoleValues[tokens.defaultTheme].light,
    )) {
      assert.ok(names.has(`--clr-${role}`), `System ${role}`);
      assert.ok(names.has(`--clr-inverse-${role}`), `System inverse ${role}`);
    }
    const named = css.indexOf('--clr-body: var(--pal-neutral-900);');
    assert.ok(named > system.index);
    if (layers)
      assert.ok(css.indexOf('@layer emulsify.themes {') > system.index);
    else assert.doesNotMatch(css, /@layer /u);
  }
});

describe('form-control()', () => {
  const { css } = sass.compileString(
    "@use 'base'; .field { @include base.form-control; }",
    sassOptions,
  );

  it('outlines every edge and gives touch inputs a larger target', () => {
    assert.match(css, /min-block-size: var\(--space-40, 2\.5rem\)/u);
    assert.match(
      css,
      /@media \(pointer: coarse\) \{\s*\.field\s*\{\s*min-block-size: max\(48px, 3rem\)/u,
    );
    assert.match(
      css,
      /border-color: var\(--forms-control-border, var\(--forms-control-edge\)\)/u,
    );
    assert.match(css, /border-width: var\(--bw-sm\)/u);
    assert.match(
      css,
      /border-radius: var\(--forms-border-radius, var\(--r-sm\)\)/u,
    );
    assert.match(css, /color-scheme: var\(--clr-scheme\)/u);
    assert.match(
      css,
      /\.field:disabled\s*\{[^}]+background-color: var\(--clr-background\)/u,
    );
    assert.match(
      css,
      /\.field:focus-visible\s*\{\s*outline: max\(2px, var\(--bw-focus, 2px\)\)\s+var\(--focus-style, solid\)\s+var\(--clr-focus, currentcolor\) !important;\s*outline-offset: var\(--focus-offset, 0\.125rem\)/u,
    );
  });

  it('uses contextual fields for the frame and its hover tint', () => {
    assert.match(css, /--forms-control-edge: var\(--clr-border\)/u);
    assert.match(
      css,
      /--forms-control-fill: var\(--forms-background-color, var\(--clr-field\)\)/u,
    );
    assert.match(
      css,
      /--forms-control-hover-fill: color-mix\(\s*in srgb,\s*var\(--clr-body\) 4%,\s*var\(--forms-control-fill\)\s*\)/u,
    );
  });

  it('animates the focus outline offset only when motion is allowed', () => {
    const transitions = css.match(/transition: [^;]+;/gu);
    assert.equal(transitions?.length, 2);
    assert.match(transitions[0], /background-color.+border-color.+box-shadow/u);
    assert.doesNotMatch(transitions[0], /outline-offset/u);
    assert.match(
      css,
      /@media \(prefers-reduced-motion: no-preference\) \{\s*\.field\s*\{\s*transition:[^;]+outline-offset/u,
    );
  });

  it('keeps focus, error, and autofill cues', () => {
    assert.match(css, /\.field:focus\s*\{\s*border-color: var\(--clr-link\)/u);
    assert.match(css, /:user-invalid\)[\s\S]*?box-shadow: inset/u);
    assert.match(css, /:autofill[^{}]*\{\s*box-shadow: 0 0 0/u);
  });
});

describe('form control structure and skin', () => {
  const compile = (mixin, options = sassOptions) =>
    sass.compileString(
      `@use 'base'; .field { @include base.${mixin}; }`,
      options,
    ).css;

  it('keeps a neutral boundary without the skin on both controls and frames', () => {
    const options = {
      loadPaths,
      importers: [createSkinImporter({ projectDir, skin: 'none' })],
    };
    const frame = compile('form-control-frame-structure', options);
    const control = compile('form-control-structure', options);
    for (const css of [frame, control]) {
      assert.match(css, /border: 1px solid currentcolor/u);
      assert.doesNotMatch(
        css,
        /--forms-control-|border-radius|background-color|transition:/u,
      );
    }
    assert.match(control, /font: inherit/u);
    assert.match(control, /:focus-visible/u);
    assert.match(control, /\[readonly\][^{}]*\{\s*border-style: dashed/u);
    assert.match(control, /:disabled[^{}]*\{\s*cursor: not-allowed/u);
    assert.match(
      control,
      /@media \(forced-colors: active\)[\s\S]*outline: 1px solid CanvasText/u,
    );
  });

  it('lets the skin replace the look while preserving structure', () => {
    const frame = compile('form-control-frame-skin');
    const control = compile('form-control-skin');
    for (const css of [frame, control]) {
      assert.match(css, /border-width: var\(--bw-sm\)/u);
      assert.match(css, /background-color: var\(--forms-control-fill\)/u);
      assert.doesNotMatch(
        css,
        /border-style|box-sizing|min-block-size|cursor:/u,
      );
    }
    assert.match(control, /padding: var\(--forms-padding,/u);
    assert.match(control, /::placeholder/u);
    assert.match(control, /:autofill/u);
  });
});

describe('Base Sass errors', () => {
  for (const [name, body, error] of [
    [
      'rejects unknown breakpoints',
      "@include base.breakpoint('unknown') { .probe { display: block; } }",
      /Unknown breakpoint "unknown"/,
    ],
    [
      'rejects off-scale spacing',
      '$value: base.space(3);',
      /Unknown spacing "3"/,
    ],
    [
      'rejects missing map keys',
      '$value: base.safe-map-get((focus: black), missing, role);',
      /safe-map-get\(\): missing role "missing"/,
    ],
    [
      'rejects non-map values',
      '$value: base.safe-map-get(null, focus, role);',
      /safe-map-get\(\): role map is null or not a map/,
    ],
    [
      'rejects unknown slide directions',
      ".probe { @include base.slide-in-start('diagonal'); }",
      /Unknown slide direction "diagonal"/,
    ],
  ]) {
    it(name, () => {
      assert.throws(
        () => sass.compileString(`@use 'base'; ${body}`, sassOptions),
        error,
      );
    });
  }
});
