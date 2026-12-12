/**
 * @file Checks built theme pairs against the kit's WCAG contrast thresholds.
 */

import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, promisify } from 'node:util';
import { contrastRatio } from '../util/color.js';
import { contrastPairs, contrastRoles } from '../util/contrast-rules.js';
import { parseThemeFile, resolveThemeFile } from '../util/theme-file.js';

const { values: args } = parseArgs({
  options: { theme: { type: 'string' }, overlay: { type: 'string' } },
});
if (args.theme && args.overlay)
  throw new Error('Use either --theme or --overlay.');
const tokensDir = new URL('../base/tokens/', import.meta.url);

async function readAuditThemes() {
  if (args.overlay) {
    const directory = await mkdtemp(join(tmpdir(), 'emulsify-token-check-'));
    try {
      await promisify(execFile)(process.execPath, [
        fileURLToPath(new URL('./build-tokens.mjs', import.meta.url)),
        '--overlay',
        args.overlay,
        '--out',
        directory,
      ]);
      return JSON.parse(await readFile(join(directory, 'tokens.json'), 'utf8'))
        .themes;
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  }

  const tokens = JSON.parse(
    await readFile(new URL('tokens.json', tokensDir), 'utf8'),
  );
  if (!args.theme) return tokens.themes;

  const [foundation, theme, source] = await Promise.all([
    readFile(new URL('_custom-properties.scss', tokensDir), 'utf8'),
    readFile(new URL('_theme-properties.scss', tokensDir), 'utf8'),
    readFile(args.theme, 'utf8'),
  ]);
  const overrides = parseThemeFile(source, tokens);
  if (!Object.keys(tokens.themes).length) return {};
  const resolved = resolveThemeFile(foundation + theme, tokens, overrides);
  const palette = (values) =>
    Object.fromEntries(
      Array.from(contrastRoles, (role) => [role, values['--clr-' + role]]),
    );
  const themes = Object.fromEntries(
    Object.entries(resolved.themes).map(([name, { light, dark }]) => [
      name,
      { light: palette(light), dark: palette(dark) },
    ]),
  );

  // Audit the bare wrappers and root too when their roles differ from the named default.
  for (const [scope, values] of [
    [':root', { light: resolved.root }],
    ['[data-component-theme]', resolved.bare],
  ]) {
    for (const [variation, properties] of Object.entries(values)) {
      const colors = palette(properties);
      if (
        Object.entries(colors).some(
          ([role, value]) =>
            value !== themes[tokens.defaultTheme][variation][role],
        )
      ) {
        (themes[scope] ??= {})[variation] = colors;
      }
    }
  }
  return themes;
}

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

const themeEntries = Object.entries((await readAuditThemes()) ?? {});
if (themeEntries.length === 0) {
  console.log(
    'No named themes are installed. Use the browser audit for the System theme.',
  );
  process.exit(0);
}

const failures = [];
let total = 0;
for (const [theme, values] of themeEntries) {
  for (const variation of ['light', 'dark']) {
    const palette = values[variation];
    if (!palette) continue;
    for (const [foreground, surface, minimum] of contrastPairs) {
      total += 1;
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

if (failures.length) {
  console.table(failures);
  console.error(`${failures.length} of ${total} token contrast checks failed.`);
  process.exitCode = 1;
} else {
  console.log(`All ${total} token contrast checks passed.`);
}
