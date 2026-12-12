/**
 * @file Checks portable CSS theme validation and token resolution.
 */

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import {
  parseThemeFile,
  resolveThemeFile,
  writeThemeFile,
} from '../src/util/theme-file.js';

const generated = new URL('../src/base/tokens/', import.meta.url);
const tokens = JSON.parse(
  await readFile(new URL('tokens.json', generated), 'utf8'),
);
const base = (
  await Promise.all(
    ['_custom-properties.scss', '_theme-properties.scss'].map((file) =>
      readFile(new URL(file, generated), 'utf8'),
    ),
  )
).join('');
const header = '/* Emulsify theme: Custom Brand (UI Kit 2.0.0) */\n';
const css = (source) => parseThemeFile(header + source, tokens);

test('theme CSS round trips root tokens, documented hooks and scoped role remaps', () => {
  const theme = css(String.raw`
    :root {
      /* Strings can contain CSS punctuation. */
      --ff-heading: "A font; { }", system-ui, sans-serif;
      --cta-background-color: var(--clr-primary)
    }
    [data-component-theme~='blue-plate'][data-component-theme~="dark"] {
      --clr-link: var(--pal-brand-100);
    }
  `);
  assert.equal(theme.name, 'Custom Brand');
  assert.equal(theme.version, '2.0.0');
  assert.deepEqual(theme.root, {
    '--ff-heading': '"A font; { }", system-ui, sans-serif',
    '--cta-background-color': 'var(--clr-primary)',
  });
  assert.deepEqual(theme.themes, {
    'blue-plate': { dark: { '--clr-link': 'var(--pal-brand-100)' } },
  });
  assert.deepEqual(
    parseThemeFile(writeThemeFile(theme, tokens), tokens),
    theme,
  );
});

test('theme CSS rejects selectors, non-token declarations and unsupported priorities', () => {
  for (const selector of [
    'main',
    ':root, main',
    ':root main',
    '[data-component-theme~="dark"]',
    '[data-component-theme="blue-plate"][data-component-theme="light"]',
    '@layer emulsify.tokens',
  ]) {
    assert.throws(
      () => css(selector + ' { --clr-link: #111; }'),
      /unsupported theme selector/iu,
    );
  }
  assert.throws(() => css('@import "theme.css";'), /invalid css/iu);
  assert.throws(
    () => css(':root { color: red; }'),
    /only CSS custom properties/iu,
  );
  assert.throws(
    () => css(':root { --clr-link: #111 ! /* comment */ IMPORTANT; }'),
    /!important/iu,
  );
  assert.throws(
    () => css(':root { --clr-link: #111 !\\69mportant; }'),
    /!important/iu,
  );
  assert.throws(
    () =>
      css(
        '[data-component-theme~="blue-plate"][data-component-theme~="light"] { --pal-brand-100: #fff; }',
      ),
    /only role tokens/iu,
  );
  assert.throws(() => parseThemeFile(':root {}', tokens), /theme header/iu);
  assert.throws(
    () =>
      writeThemeFile(
        {
          name: 'A',
          version: '2.0.0',
          root: { '--clr-link': '#111; --clr-body: #fff' },
        },
        tokens,
      ),
    /cannot serialize/iu,
  );
});

test('theme CSS suggests corrections for unknown token and theme names', () => {
  assert.throws(
    () => css(':root { --pal-brnad-800: #111; }'),
    /did you mean --pal-brand-800/iu,
  );
  assert.throws(
    () =>
      css(
        '[data-component-theme~="blue-plte"][data-component-theme~="dark"] { --clr-link: #fff; }',
      ),
    /did you mean blue-plate/iu,
  );
});

test('a theme override resolves palette chains, fallbacks, and scope-specific color roles', () => {
  const theme = css(
    ':root { --pal-brand-800: var(--pal-brand-700); --pal-brand-700: #111;' +
      ' --space-section: var(--cta-border-color, calc(2 * var(--space-24))); }' +
      ' [data-component-theme~="cast-iron"][data-component-theme~="dark"] { --clr-link: var(--pal-brand-800); }',
  );
  const built = resolveThemeFile(base, tokens);
  const result = resolveThemeFile(base, tokens, theme);
  assert.equal(result.root['--clr-link'], '#111111');
  assert.equal(result.root['--space-section'], 'calc(2 * 1.5rem)');
  assert.equal(result.themes['cast-iron'].dark['--clr-link'], '#111111');
  assert.equal(result.bare.dark['--clr-link'], built.bare.dark['--clr-link']);
  assert.equal(
    result.themes['sea-salt'].dark['--clr-link'],
    built.themes['sea-salt'].dark['--clr-link'],
  );
  assert.equal(
    result.themes['cast-iron'].dark['--clr-layer'],
    result.themes['cast-iron'].dark['--clr-layer-1'],
  );

  for (const source of [
    ':root { --pal-brand-800: var(--pal-brand-800); }',
    ':root { --pal-brand-800: var(--pal-white, var(--pal-brand-800)); }',
    ':root { --pal-brand-800: var(--pal-brand-700); --pal-brand-700: var(--pal-brand-800); }',
  ]) {
    assert.throws(
      () => resolveThemeFile(base, tokens, css(source)),
      /circular token reference/iu,
    );
  }
  assert.throws(
    () =>
      resolveThemeFile(
        base,
        tokens,
        css(':root { --pal-brand-800: var(--oops); }'),
      ),
    /undefined token or hook --oops/iu,
  );
});

test('tokens:check rejects a CSS theme when a resolved foreground fails contrast', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'emulsify-theme-check-test-'));
  const file = join(directory, 'poor-contrast.css');
  try {
    await writeFile(file, header + ':root { --clr-link: var(--pal-white); }\n');
    const result = spawnSync(
      process.execPath,
      ['src/tokens/check-tokens.mjs', '--theme', file],
      { encoding: 'utf8' },
    );
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stdout, /:root/u);
    assert.match(result.stderr, /token contrast checks failed/u);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
