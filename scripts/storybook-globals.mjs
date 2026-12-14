/**
 * @file Shares preview URLs, test palette fixtures and painted color checks.
 */

import {
  mkdtemp,
  readFile,
  readdir,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import tokens from '../src/base/tokens/tokens.json' with { type: 'json' };
import { parseThemeFile } from '../src/util/theme-file.js';
import { assertPaintedColorways } from './painted-colorways.mjs';

const palettes = new Map();

/** Encode only public globals. Test palettes are served separately. */
export function storybookGlobals({ skin, colorway, variation, settings }) {
  for (const [key, value] of Object.entries({ skin, settings })) {
    if (value !== undefined && !/^[a-z0-9-]+$/u.test(value))
      throw new Error(`--${key} requires a lowercase slug or none.`);
  }
  if (
    colorway !== undefined &&
    colorway !== 'system' &&
    !Object.hasOwn(tokens.colorways, colorway)
  )
    throw new Error(
      `Unknown --colorway "${colorway}". Choose an installed name or system.`,
    );
  if (variation !== undefined && !['light', 'dark'].includes(variation))
    throw new Error('--variation requires light or dark.');
  return [
    skin && `skin:${skin}`,
    colorway && `colorway:${colorway}`,
    variation && `colorwayVariation:${variation}`,
    settings && settings !== 'none' && `settings:${settings}`,
  ]
    .filter(Boolean)
    .join(';');
}

/** Serve a private iframe with the palette in the cascade before first paint. */
async function paletteDirectory(root, palette, temporary) {
  if (palette === 'default') return root;
  if (!['custom', 'alternate'].includes(palette))
    throw new Error('--palette requires default, custom or alternate.');
  const css = await readFile(
    new URL(`../tests/fixtures/palettes/${palette}.css`, import.meta.url),
    'utf8',
  );
  const { root: overrides } = parseThemeFile(css, tokens);
  palettes.set(palette, overrides);
  const directory = await mkdtemp(join(tmpdir(), 'emulsify-palette-'));
  temporary.push(directory);
  // Keep the build immutable and preserve paths used by Storybook and its assets.
  for (const name of await readdir(root)) {
    if (name !== 'iframe.html')
      await symlink(join(root, name), join(directory, name));
  }
  const iframe = await readFile(join(root, 'iframe.html'), 'utf8');
  await writeFile(
    join(directory, 'iframe.html'),
    iframe.replace('</head>', `<style>${css}</style></head>`),
  );
  return directory;
}

/** Start one local server per requested palette, sharing the static build. */
export async function startPaletteServer(
  directory,
  choices = ['default'],
  serve,
) {
  if (!serve) {
    const core = import.meta.resolve('@emulsify/core/package.json');
    const { startStorybookServer } = await import(
      new URL('./scripts/a11y.js', core)
    );
    serve = startStorybookServer;
  }
  const temporary = [];
  const servers = new Map();
  async function close() {
    try {
      await Promise.all(
        Array.from(servers.values(), (server) => server.close()),
      );
    } finally {
      await Promise.all(
        temporary.map((path) => rm(path, { recursive: true, force: true })),
      );
    }
  }
  try {
    for (const palette of new Set(choices.map((name) => name ?? 'default'))) {
      const root = await paletteDirectory(
        resolve(directory),
        palette,
        temporary,
      );
      servers.set(palette, await serve(root));
    }
  } catch (error) {
    await close();
    throw error;
  }
  return {
    baseUrl: servers.values().next().value.baseUrl,
    urlFor: (palette = 'default') => servers.get(palette).baseUrl,
    close,
  };
}

/** Verify the requested preview has rendered, including any test-only palette. */
export async function waitForPreviewGlobals(page, values) {
  const { skin, settings, palette } = values;
  if (skin) await page.waitForSelector(`head[data-emulsify-skin="${skin}"]`);
  if (settings && settings !== 'none')
    await page.waitForSelector(`head[data-emulsify-settings="${settings}"]`);
  if (palette && palette !== 'default') {
    const expected = palettes.get(palette);
    if (!expected) throw new Error(`Missing test palette: ${palette}`);
    const wrong = await page.evaluate((overrides) => {
      const style = getComputedStyle(document.documentElement);
      return Object.keys(overrides).filter(
        (key) => style.getPropertyValue(key).trim() !== overrides[key],
      );
    }, expected);
    if (wrong.length)
      throw new Error(`Unapplied ${palette} palette: ${wrong.join(', ')}`);
  }
  await assertPaintedColorways(page, values);
}
