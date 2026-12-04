/**
 * @file Runs the shared Sass API assertions and compilation checks.
 */

import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import * as sass from 'sass';
import sassTrue from 'sass-true';

sassTrue.runSass(
  { describe, it, sass },
  join(import.meta.dirname, 'base.test.scss'),
);

const sassOptions = { loadPaths: [join(import.meta.dirname, '../src')] };

describe('form-control()', () => {
  const { css } = sass.compileString(
    "@use 'base'; .field { @include base.form-control; }",
    sassOptions,
  );

  it('retains the tray boundary hook, minimum target and themed native UI', () => {
    assert.match(css, /min-block-size: var\(--space-48, 3rem\)/u);
    assert.match(css, /border-block-end-color: var\(--forms-control-border,/u);
    assert.match(css, /color-scheme: var\(--clr-scheme\)/u);
    assert.match(css, /\.field:focus-visible\s*\{\s*outline:/u);
  });

  it('keeps stationary feedback and gates the focus bar transition', () => {
    assert.match(
      css,
      /\.field:focus\s*\{\s*border-block-end-color: var\(--forms-control-accent\)/u,
    );
    assert.match(
      css,
      /@media \(prefers-reduced-motion: no-preference\) \{\s*\.field:focus\s*\{\s*background-image: linear-gradient\([^;]+;\s*background-size: 100%/u,
    );
    assert.match(
      css,
      /transition: background-color [^;]+box-shadow [^;]+;\s*\}\s*@media \(prefers-reduced-motion: no-preference\) \{\s*\.field\s*\{\s*transition:[^;]+background-size /u,
    );
    assert.match(css, /:user-invalid\)[\s\S]*?box-shadow: inset/u);
    assert.match(css, /:autofill[^{}]*\{\s*box-shadow: 0 0 0/u);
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
