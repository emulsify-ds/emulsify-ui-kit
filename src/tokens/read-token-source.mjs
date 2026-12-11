/**
 * @file Reads the kit's DTCG files into one Style Dictionary source.
 */

import { readFile } from 'node:fs/promises';
import { mergeBrandOverlay } from './brand-overlay.mjs';

const sourceFiles = [
  'type',
  'space',
  'shape',
  'opacity',
  'motion',
  'breakpoints',
];

export async function readTokenSource(
  sourceDir = new URL('./', import.meta.url),
  { overlay: overlayPath } = {},
) {
  const read = async (name) =>
    JSON.parse(
      await readFile(new URL(`${name}.tokens.json`, sourceDir), 'utf8'),
    );
  const { palette, $extensions } = await read('palette');
  const { themes: themeNames, defaultTheme } = $extensions['org.emulsify'];
  const themes = Object.fromEntries(
    await Promise.all(
      themeNames.map(async (name) => [name, await read(`themes/${name}`)]),
    ),
  );
  const groups = await Promise.all(sourceFiles.map(read));

  const source = {
    tokens: Object.assign({ palette, themes }, ...groups),
    themeNames,
    defaultTheme,
  };
  const overlay = overlayPath
    ? JSON.parse(await readFile(overlayPath, 'utf8'))
    : await read('brand').catch((error) => {
        if (error.code !== 'ENOENT') throw error;
      });
  if (overlay === undefined) return source;
  const merged = mergeBrandOverlay(source, overlay);
  const hookOverrides = overlay.$extensions?.['org.emulsify']?.hooks;
  return hookOverrides === undefined ? merged : { ...merged, hookOverrides };
}
