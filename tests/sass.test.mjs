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

  it('outlines every edge and gives touch inputs a larger target', () => {
    assert.match(css, /min-block-size: var\(--space-40, 2\.5rem\)/u);
    assert.match(
      css,
      /@media \(pointer: coarse\) \{\s*\.field\s*\{\s*min-block-size: var\(--space-48, 3rem\)/u,
    );
    assert.match(
      css,
      /border: var\(--bw-sm\) solid\s+var\(--forms-control-border, var\(--forms-control-edge\)\)/u,
    );
    assert.match(css, /border-radius: var\(--r-sm\)/u);
    assert.match(css, /color-scheme: var\(--clr-scheme\)/u);
    assert.match(
      css,
      /--forms-control-fill: color-mix\(in srgb, var\(--clr-body\) 6%/u,
    );
    assert.match(
      css,
      /--forms-control-hover-fill: color-mix\(\s*in srgb,\s*var\(--clr-body\) 8%/u,
    );
    assert.match(
      css,
      /\.field:disabled\s*\{[^}]+background-color: var\(--clr-background\)/u,
    );
    assert.match(
      css,
      /\.field:focus-visible\s*\{\s*outline: [^;]+ solid var\(--clr-focus\)/u,
    );
  });

  it('uses a stronger tint inside dark field frames', () => {
    assert.match(css, /@supports \(color: light-dark\(black, white\)\)/u);
    assert.match(
      css,
      /--forms-control-fill: light-dark\([^;]+var\(--clr-body\) 11%/u,
    );
    assert.match(
      css,
      /--forms-control-hover-fill: light-dark\([^;]+var\(--clr-body\) 13%/u,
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
