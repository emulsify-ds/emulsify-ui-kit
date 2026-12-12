/**
 * @file Discovers installed DTCG color sources and their default theme.
 */

import { readdir, readFile } from 'node:fs/promises';
import { isThemeName } from './brand-overlay.mjs';

const missing = (fallback) => (error) => {
  if (error.code !== 'ENOENT') throw error;
  return fallback;
};

/**
 * Loads the palette and named themes, using the optional roster as an ordering hint.
 */
export async function readThemeSources(
  themeDir = new URL('../themes/', import.meta.url),
) {
  const read = async (file) =>
    JSON.parse(await readFile(new URL(file, themeDir), 'utf8'));
  const [files, { palette }, config] = await Promise.all([
    readdir(themeDir).catch(missing([])),
    read('palette.tokens.json').catch(missing({ palette: {} })),
    read('themes.json').catch(missing({})),
  ]);
  const suffix = '.tokens.json';
  const names = files
    .filter((file) => file !== 'palette.tokens.json' && file.endsWith(suffix))
    .map((file) => file.slice(0, -suffix.length))
    .sort();
  for (const name of names) {
    if (!isThemeName(name))
      throw new Error(`Invalid theme file name "${name}".`);
  }
  const requested = config.themes ?? [];
  if (!Array.isArray(requested))
    throw new Error('src/themes/themes.json must list themes in an array.');
  const themeNames = [
    ...new Set([...requested.filter((name) => names.includes(name)), ...names]),
  ];
  const defaultTheme = names.includes(config.defaultTheme)
    ? config.defaultTheme
    : (themeNames[0] ?? '');
  const themes = Object.fromEntries(
    await Promise.all(
      themeNames.map(async (name) => [name, await read(`${name}${suffix}`)]),
    ),
  );
  return { palette, themes, themeNames, defaultTheme };
}
