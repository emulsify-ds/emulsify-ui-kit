/**
 * @file Reads the kit's DTCG files into one Style Dictionary source.
 */

import { readFile } from 'node:fs/promises';
import { defaultPalette, defaultSeeds } from '../util/colorway-recipe.js';
import { mergeBrandOverlay } from './brand-overlay.mjs';
import {
  colorwayDirectory,
  readColorwaySources,
} from './read-colorway-sources.mjs';

const sourceFiles = ['space', 'focus', 'breakpoints'];

/**
 * Scope file-local references before Style Dictionary sees the combined tree.
 * The file can be copied under any name. Only steps that the final role
 * mappings use, after applying the project's overlay, become CSS properties.
 */
function qualifyRamps({ palette, colorways }) {
  for (const [name, colorway] of Object.entries(colorways)) {
    const { ramps } = colorway;
    if (!ramps) continue;
    const local = {};
    for (const mode of ['light', 'dark']) {
      for (const token of Object.values(colorway[mode])) {
        const match = /^\{ramps\.([a-z]+)\.(\d+)\}$/u.exec(token.$value);
        if (!match) continue;
        const [, family, step] = match;
        const source =
          Object.hasOwn(defaultSeeds, family) && ramps[family]?.[step];
        if (!source)
          throw new Error(`Missing ${name} ramp step ${family}.${step}.`);
        (local[family] ??= {})[step] = source;
        token.$value = `{palette.local.${name}.${family}.${step}}`;
      }
    }
    (palette.local ??= {})[name] = local;
    delete colorway.ramps;

    // A standalone download also works as the first colorway on System.
    for (const [key, value] of Object.entries(defaultPalette)) {
      palette[key] ??= {
        $type: 'color',
        $value: value,
        $description: `Sets the ${key} palette color.`,
      };
    }
  }
}

export async function readTokenSource(
  sourceDir = new URL('./', import.meta.url),
  { overlay: overlayPath } = {},
) {
  const read = async (name) =>
    JSON.parse(
      await readFile(new URL(`${name}.tokens.json`, sourceDir), 'utf8'),
    );
  const [{ palette, colorways, colorwayNames, defaultColorway }, groups] =
    await Promise.all([
      readColorwaySources(await colorwayDirectory(new URL('../', sourceDir))),
      Promise.all(sourceFiles.map(read)),
    ]);

  const source = {
    tokens: Object.assign({ palette, colorways }, ...groups),
    colorwayNames,
    defaultColorway,
  };
  const overlay = overlayPath
    ? JSON.parse(await readFile(overlayPath, 'utf8'))
    : await read('brand').catch((error) => {
        if (error.code !== 'ENOENT') throw error;
      });
  const selected =
    overlay === undefined ? source : mergeBrandOverlay(source, overlay);
  qualifyRamps(selected.tokens);
  return selected;
}
