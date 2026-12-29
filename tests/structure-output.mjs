/** @file Check both Vite's in-memory build and the installed Drupal files. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import limits from './fixtures/structure-css-bytes.json' with { type: 'json' };

// The CLI job has dependencies in the starter, not in the kit checkout.
const project = createRequire(resolve('package.json'));
const { parse } = createRequire(project.resolve('@emulsify/core/package.json'))(
  'postcss-scss',
);

function checkSheet(file, source, systemOnly) {
  const sheet = parse(source, { from: file });
  sheet.walkAtRules((rule) => {
    assert.doesNotMatch(
      rule.name,
      /^(?:font-face|(?:-webkit-)?keyframes|import)$/iu,
      file,
    );
  });
  sheet.walkDecls(({ prop, value, parent }) => {
    const where = file + ' ' + prop;
    assert.doesNotMatch(
      prop,
      /^(?:-webkit-)?(?:animation(?:-.+)?|transition(?:-.+)?|(?:box|text)-shadow|border(?:-.+)?-radius|backdrop-filter)$/iu,
      where,
    );
    assert.doesNotMatch(value, /(?:gradient|drop-shadow)\(/iu, where);
    // Installed palettes may define tokens. Unstyled controls still use
    // system colors, inherited ink or a reset (0 0 is a minified background).
    if (
      !prop.startsWith('--') &&
      /^(?:background|color|fill|stroke|.+-color)$/u.test(prop)
    ) {
      assert.match(
        value,
        /^(?:inherit|currentcolor|transparent|#0000|0 0|none|canvas(?:text)?|button(?:face|text)|field(?:text)?|linktext|graytext|highlight(?:text)?)$/iu,
        where,
      );
    }
    if (prop === 'scroll-behavior') assert.notEqual(value, 'smooth', where);
    // Normalize keeps code fixed-width and lets form controls inherit text.
    if (prop === 'font-family') {
      assert.equal(file, 'base/base.css', where);
      assert.match(value, /^(?:inherit|monospace)$/u, where);
    }
    if (prop === 'font') assert.equal(value, 'inherit', where);
    // Language uses inline SVG masks to identify the current choice and toggle.
    if (/url\(/iu.test(value)) {
      assert.equal(file, 'components/navigation/language/language.css', where);
      assert.match(prop, /^(?:-webkit-)?mask(?:-image)?$/u, where);
      assert.match(value, /^url\(["']?data:image\/svg\+xml,/iu, where);
    }
    if (systemOnly) {
      assert.doesNotMatch(prop, /^--pal-/u, where);
      assert.doesNotMatch(value, /var\(--pal-/u, where);
      if (prop.startsWith('--clr-')) {
        for (const [, word] of parent.selector.matchAll(
          /data-component-colorway~=["']?([\w-]+)/gu,
        )) {
          assert.ok(
            ['light', 'dark'].includes(word),
            'Unexpected colorway ' + word,
          );
        }
      }
    }
  });
}

// Keys are Vite output names before Core mirrors components into Drupal.
export function checkStructureOutput(files, systemOnly = false) {
  let total = 0;
  const sizes = new Map();
  for (const [file, source] of files) {
    // Drupal's empty starter preserves an otherwise empty font directory.
    if (
      file.startsWith('storybook/') ||
      (file === 'assets/fonts/.gitkeep' && !source)
    )
      continue;
    assert.doesNotMatch(
      file,
      /(?:^|\/)(?:textures|fonts|air|images\/example)\/|\.(?:woff2?|ttf|otf|eot)$|(?:^|\/)(?:pointer-light(?:-.*)?|teaser|stats-group)\.js$/iu,
      file,
    );
    if (file.endsWith('.js')) {
      assert.doesNotMatch(
        source,
        /attachPointerLight|data-pointer-lit|emulsify-(?:hero|teaser)-pointer|emulsify-stats-group-numerals/u,
        file,
      );
    }
    if (!file.endsWith('.css')) continue;
    checkSheet(file, source, systemOnly);
    const bytes = Buffer.byteLength(source);
    total += bytes;
    sizes.set(file, bytes);
  }
  const profile = systemOnly ? limits.system : limits.repository;
  for (const [label, bytes, limit] of [
    ['Base', sizes.get('base/base.css'), profile.base],
    ['Layout', sizes.get('layout/layout.css'), limits.layout],
    ['total', total, profile.total],
  ])
    assert.ok(
      bytes > 0 && bytes <= limit,
      `Structure only ${label}: ${bytes} bytes (limit ${limit})`,
    );
  if (systemOnly)
    assert.match(files.get('base/base.css'), /--clr-body:\s*canvastext/iu);
}
