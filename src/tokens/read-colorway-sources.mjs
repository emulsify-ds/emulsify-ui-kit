/**
 * @file Discover installed DTCG colorways, with optional order and default hints.
 */

import { readdir, readFile } from 'node:fs/promises';
import { isColorwayName } from './brand-overlay.mjs';
import { colorwayKeys, translateColorwayRefs } from './colorway-input.mjs';

async function list(directory) {
  try {
    return await readdir(directory);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return [];
  }
}

const suffix = '.tokens.json';
const paletteFile = 'palette.tokens.json';
const hasSources = (files) =>
  files.some(
    (file) =>
      file.endsWith(suffix) ||
      file === 'themes.json' ||
      file === 'colorways.json',
  );

/** Resolve the source folder once for both the reader and local commands. */
export async function colorwayDirectory(src, warn = console.warn) {
  const current = new URL('colorways/', src);
  const legacy = new URL('themes/', src);
  if (!hasSources(await list(legacy))) return current;
  if (hasSources(await list(current))) {
    throw new Error(
      'Found sources in both src/themes and src/colorways. Reconcile the files in src/colorways before rebuilding.',
    );
  }
  warn('Reading legacy src/themes. Move the color sources to src/colorways.');
  return legacy;
}

export async function readColorwaySources(source, warn = console.warn) {
  const directory =
    source ?? (await colorwayDirectory(new URL('../', import.meta.url), warn));
  const files = await list(directory);
  const read = async (file) =>
    JSON.parse(await readFile(new URL(file, directory), 'utf8'));
  const configs = ['colorways.json', 'themes.json'].filter((file) =>
    files.includes(file),
  );
  if (configs.length > 1) {
    throw new Error(
      'Found both themes.json and colorways.json. Combine their settings in colorways.json.',
    );
  }
  const [config] = configs;
  if (config === 'themes.json')
    warn('Reading legacy themes.json. Rename it to colorways.json.');
  const roster = config ? colorwayKeys(await read(config), config, warn) : {};
  const names = files
    .filter((file) => file !== paletteFile && file.endsWith(suffix))
    .map((file) => file.slice(0, -suffix.length))
    .sort();
  for (const name of names) {
    if (!isColorwayName(name))
      throw new Error(`Invalid colorway file name "${name}".`);
  }
  const requested = roster.colorways ?? [];
  if (!Array.isArray(requested))
    throw new Error(`${config} must list colorways in an array.`);
  const colorwayNames = [
    ...new Set([...requested.filter((name) => names.includes(name)), ...names]),
  ];
  const defaultColorway = names.includes(roster.defaultColorway)
    ? roster.defaultColorway
    : (colorwayNames[0] ?? '');
  const colorways = Object.fromEntries(
    await Promise.all(
      colorwayNames.map(async (name) => {
        const file = name + suffix;
        return [name, translateColorwayRefs(await read(file), file, warn)];
      }),
    ),
  );
  const { palette } = files.includes(paletteFile)
    ? translateColorwayRefs(await read(paletteFile), paletteFile, warn)
    : { palette: {} };
  return { palette, colorways, colorwayNames, defaultColorway };
}
