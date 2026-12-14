/**
 * @file Checks colorway contrast and portable skin settings declarations.
 */

import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, promisify } from 'node:util';
import { contrastRatio } from '../util/color.js';
import { contrastPairs, contrastRoles } from '../util/contrast-rules.js';
import { parseSkinSettingsFile } from '../util/skin-settings-file.js';
import { parseThemeFile, resolveThemeFile } from '../util/theme-file.js';
import { readSkinMetadata } from './read-skin-tokens.mjs';

const { values: args } = parseArgs({
  options: {
    theme: { type: 'string' },
    overlay: { type: 'string' },
    settings: { type: 'string' },
  },
});
if (Object.keys(args).length > 1)
  throw new Error('Choose one of --theme, --overlay, and --settings.');
const tokensDir = new URL('../base/tokens/', import.meta.url);

if (args.settings !== undefined) {
  const [css, rawTokens, index, skins] = await Promise.all([
    readFile(args.settings, 'utf8'),
    readFile(new URL('tokens.json', tokensDir), 'utf8'),
    readFile(new URL('../components/components.json', import.meta.url), 'utf8'),
    readSkinMetadata(),
  ]);
  const { skin, version } = parseSkinSettingsFile(css, {
    tokens: { ...JSON.parse(rawTokens), skins },
    components: JSON.parse(index),
  });
  console.log(`Skin settings for ${skin} are valid (UI Kit ${version}).`);
  process.exit(0);
}

async function readAuditColorways() {
  if (args.overlay) {
    const directory = await mkdtemp(join(tmpdir(), 'emulsify-token-check-'));
    try {
      const { stderr } = await promisify(execFile)(process.execPath, [
        fileURLToPath(new URL('./build-tokens.mjs', import.meta.url)),
        '--overlay',
        args.overlay,
        '--out',
        directory,
      ]);
      if (stderr) process.stderr.write(stderr);
      const { colorways } = JSON.parse(
        await readFile(join(directory, 'tokens.json'), 'utf8'),
      );
      return { colorways };
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  }

  const tokens = JSON.parse(
    await readFile(new URL('tokens.json', tokensDir), 'utf8'),
  );
  if (!args.theme) return { colorways: tokens.colorways };

  const [foundation, mappings, source] = await Promise.all([
    readFile(new URL('_custom-properties.scss', tokensDir), 'utf8'),
    readFile(new URL('_colorway-properties.scss', tokensDir), 'utf8'),
    readFile(args.theme, 'utf8'),
  ]);
  const overrides = parseThemeFile(source, tokens);
  if (!Object.keys(tokens.colorways).length) return { colorways: {} };
  const resolved = resolveThemeFile(foundation + mappings, tokens, overrides);
  const palette = (values) =>
    Object.fromEntries(
      Array.from(contrastRoles, (role) => [role, values['--clr-' + role]]),
    );
  const colorways = Object.fromEntries(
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
            value !== colorways[tokens.defaultColorway][variation][role],
        )
      ) {
        (colorways[scope] ??= {})[variation] = colors;
      }
    }
  }
  return { colorways, bareDark: palette(resolved.bare.dark) };
}

function color(palette, role, colorway, variation) {
  const value = palette?.[role];
  if (
    typeof value !== 'string' ||
    !/^#(?:[\da-f]{3}|[\da-f]{6})$/iu.test(value)
  ) {
    throw new Error(
      `${colorway} ${variation} ${role} needs an opaque hex color. Received ${JSON.stringify(value)}.`,
    );
  }
  return value;
}

const { colorways, bareDark } = await readAuditColorways();
const colorwayEntries = Object.entries(colorways);
if (colorwayEntries.length === 0) {
  console.log(
    'No named colorways are installed. Use the browser audit for System.',
  );
  process.exit(0);
}

const failures = [];
let total = 0;
for (const [colorway, values] of colorwayEntries) {
  const dark =
    colorway === ':root' || colorway === '[data-component-theme]'
      ? bareDark
      : values.dark;
  for (const variation of ['light', 'dark']) {
    const palette = values[variation];
    if (!palette) continue;
    for (const [
      foreground,
      surface,
      minimum,
      foregroundVariation,
    ] of contrastPairs) {
      total += 1;
      const ink = color(
        foregroundVariation ? dark : palette,
        foreground,
        colorway,
        foregroundVariation ?? variation,
      );
      const backdrop = color(palette, surface, colorway, variation);
      const ratio = contrastRatio(ink, backdrop);
      if (ratio < minimum) {
        failures.push({
          colorway,
          variation,
          foreground: `${foregroundVariation ? `${foregroundVariation} ` : ''}${foreground} ${ink}`,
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
