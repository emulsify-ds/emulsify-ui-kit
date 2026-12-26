/**
 * @file Reads the kit's DTCG files into one Style Dictionary source.
 */

import { readFile } from 'node:fs/promises';
import { mergeBrandOverlay } from './brand-overlay.mjs';
import {
  colorwayDirectory,
  readColorwaySources,
} from './read-colorway-sources.mjs';

const sourceFiles = ['space', 'focus', 'breakpoints'];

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
  if (overlay === undefined) return source;
  return mergeBrandOverlay(source, overlay);
}
