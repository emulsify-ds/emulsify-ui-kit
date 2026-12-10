/**
 * @file Checks built theme pairs against the kit's WCAG contrast thresholds.
 */

import { readFile } from 'node:fs/promises';
import { contrastRatio } from '../util/token-story.js';

const path = new URL('../base/tokens/tokens.json', import.meta.url);
const { themes } = JSON.parse(await readFile(path, 'utf8'));
const surfaces = ['background', 'layer-1', 'layer-2', 'field-1', 'field-2'];
const pairs = [
  ...['body', 'heading', 'link', 'link-hover'].flatMap((foreground) =>
    surfaces.map((surface) => [foreground, surface, 4.5]),
  ),
  ['on-error', 'error', 4.5],
  ...surfaces.map((surface) => ['border', surface, 3]),
  ...surfaces.slice(0, 3).map((surface) => ['focus', surface, 3]),
];

function color(palette, role, theme, variation) {
  const value = palette?.[role];
  if (
    typeof value !== 'string' ||
    !/^#(?:[\da-f]{3}|[\da-f]{6})$/iu.test(value)
  ) {
    throw new Error(
      `${theme} ${variation} ${role} needs an opaque hex color. Received ${JSON.stringify(value)}.`,
    );
  }
  return value;
}

const themeEntries = Object.entries(themes ?? {});
if (themeEntries.length === 0) {
  throw new Error(
    'No built theme values found. Run npm run tokens:build first.',
  );
}

const failures = [];
for (const [theme, values] of themeEntries) {
  for (const variation of ['light', 'dark']) {
    const palette = values[variation];
    for (const [foreground, surface, minimum] of pairs) {
      const ink = color(palette, foreground, theme, variation);
      const backdrop = color(palette, surface, theme, variation);
      const ratio = contrastRatio(ink, backdrop);
      if (ratio < minimum) {
        failures.push({
          theme,
          variation,
          foreground: `${foreground} ${ink}`,
          background: `${surface} ${backdrop}`,
          contrast: `${ratio.toFixed(3)}:1`,
          required: `${minimum}:1`,
        });
      }
    }
  }
}

const total = themeEntries.length * 2 * pairs.length;
if (failures.length) {
  console.table(failures);
  console.error(`${failures.length} of ${total} token contrast checks failed.`);
  process.exitCode = 1;
} else {
  console.log(`All ${total} token contrast checks passed.`);
}
