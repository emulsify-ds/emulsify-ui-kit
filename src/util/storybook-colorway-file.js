/**
 * @file Opens portable colorways and recovers colors from earlier Builder drafts.
 */

import tokens from '../base/tokens/tokens.json' with { type: 'json' };
import summary from '../components/components.summary.json' with { type: 'json' };
import { parseColor, toHex } from './color.js';
import { roleProperties } from './colorway-preview.js';
import {
  createColorway,
  defaultSeeds,
  isColorwayName,
  roleRamps,
} from './colorway-recipe.js';
import { parseThemeFile, writeThemeFile } from './theme-file.js';

const variations = ['light', 'dark'];
const shared = {};
for (const { name, value, tier } of tokens.reference) {
  if (tier === 'palette') shared[name] = value;
}

/**
 * Include the prospective name for theme validation before token installation.
 * @param {string} name - Exported colorway slug.
 * @returns {object} Allowed role tokens and selectors.
 */
function reference(name) {
  return { reference: tokens.reference, colorways: { [name]: {} } };
}

/**
 * Export only this colorway's two role scopes. Palette overrides on the root
 * would change the installed colorways that share those steps.
 * @param {object} draft - Resolved colorway and portable source.
 * @returns {string} Project CSS with editable seed settings.
 */
export function exportBuilderCss(draft) {
  const { name, roles, file } = draft;
  const styles = {};
  for (const mode of variations) styles[mode] = roleProperties(roles, mode);
  const css = writeThemeFile(
    { name, version: summary.version, themes: { [name]: styles } },
    reference(name),
  );
  const metadata = { version: 2, ...file.$extensions['org.emulsify'] };
  const comment =
    '/* emulsify-colorway-builder: ' + JSON.stringify(metadata) + ' */';
  return css.replace(':root {\n}', comment);
}

/**
 * Convert the first new or edited mapping in an old multi-colorway draft.
 * Only opaque seed colors and recognized role steps can cross into the recipe.
 * @param {object} saved - Legacy version 1 settings.
 * @returns {object} One draft, with a notice about the conversion.
 */
function convertLegacy(saved) {
  if (saved.colorways && saved.sectionThemes)
    throw new Error(
      'Found both sectionThemes and colorways. Keep only colorways.',
    );
  if (
    saved.preset &&
    !Object.keys(saved.seeds ?? {}).length &&
    !Object.keys(saved.overrides ?? {}).length
  )
    throw new Error(
      'Palette presets are retired. Choose a file that contains your saved colors.',
    );
  const palette = { ...shared };
  const rows = saved.colorways ?? saved.sectionThemes ?? [];
  if (!Array.isArray(rows)) throw new Error('Invalid saved colorways.');
  let selected;
  for (const row of rows) {
    if (!isColorwayName(row?.name))
      throw new Error('Invalid saved colorway name.');
    if (row.name !== row.source) {
      selected = row;
      break;
    }
    if (row.light || row.dark) selected ??= row;
  }

  const title = selected?.name ?? saved.name ?? '';
  if (typeof title !== 'string') throw new Error('Invalid draft name.');
  let name = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-|-$/gu, '');
  if (!isColorwayName(name)) name = 'custom-colorway';
  if (Object.hasOwn(tokens.colorways, name)) name += '-copy';

  const seeds = { ...defaultSeeds };
  for (const [family, seed] of Object.entries(saved.seeds ?? {})) {
    const key = family === 'brand' ? 'primary' : family;
    if (!Object.hasOwn(seeds, key))
      throw new Error('Unknown color seed ' + key + '.');
    seeds[key] = toHex(parseColor(seed));
  }
  // With individual step edits but no seed, use the edit nearest the middle.
  const distance = {};
  for (const [token, color] of Object.entries(saved.overrides ?? {})) {
    if (saved.spacingScale !== undefined && !token.startsWith('--pal-'))
      continue;
    const match = /^--pal-(brand|accent|support|neutral)-(\d+)$/u.exec(token);
    if (!match) {
      if (/^--pal-(success|info|warning|error|error-dark)$/u.test(token))
        continue;
      throw new Error('Unknown Colorway Builder token ' + token + '.');
    }
    const value = toHex(parseColor(color));
    palette[token] = value;
    const [, family, step] = match;
    const diff = Math.abs(Number(step) - 500);
    if (!saved.seeds?.[family] && (distance[family] ?? Infinity) > diff) {
      seeds[family === 'brand' ? 'primary' : family] = value;
      distance[family] = diff;
    }
  }

  const overrides = {};
  const { ramps } = createColorway({ name, seeds });
  for (const variation of variations) {
    for (const [role, token] of Object.entries(selected?.[variation] ?? {})) {
      if (!Object.hasOwn(roleRamps, role)) continue;
      const family = roleRamps[role];
      const match = /^--pal-(brand|accent|support|neutral)-(\d+)$/u.exec(token);
      if (!match) continue;
      const [, source, step] = match;
      if (family === 'secondary' && palette[token])
        seeds.secondary = palette[token];
      if (
        (source === 'brand' ? 'primary' : source) === family &&
        Object.hasOwn(ramps[family], step)
      ) {
        (overrides[variation] ??= {})[role] = step;
      }
    }
  }
  return {
    name,
    seeds,
    overrides,
    notice:
      'Converted the previous draft into one colorway. Check the seeds and both previews. Only compatible role choices carry over.',
  };
}

/**
 * Compare the supplied structure rather than object key order.
 * @param {*} actual - Parsed data from the input.
 * @param {*} expected - Output reconstructed from settings.
 * @returns {boolean} Whether the input matches its saved settings.
 */
function matches(actual, expected) {
  if (actual === expected) return true;
  if (
    !actual ||
    !expected ||
    typeof expected !== 'object' ||
    typeof actual !== 'object'
  )
    return false;
  if (Array.isArray(actual) !== Array.isArray(expected)) return false;
  const keys = Object.keys(expected);
  if (keys.length !== Object.keys(actual).length) return false;
  for (const key of keys) {
    if (!Object.hasOwn(actual, key) || !matches(actual[key], expected[key]))
      return false;
  }
  return true;
}

/**
 * Read settings without executing CSS, trusting imported references or
 * applying a project's old shared palette to other installed colorways.
 * @param {string} text - JSON token file, exported CSS or serialized local draft.
 * @returns {object} Editable name, normalized seeds, fine-tunes and any conversion notice.
 */
export function importDraft(text) {
  const source = text.trim();
  const css = source.startsWith('/*');
  let data = source;
  if (css) {
    const comments = [
      ...source.matchAll(
        /^\/\* emulsify-(?:theme|colorway)-builder: (\{.+\}) \*\/$/gmu,
      ),
    ];
    if (comments.length !== 1)
      throw new Error('Choose a CSS file exported by Colorway Builder.');
    data = comments[0][1];
  }
  let input;
  try {
    input = JSON.parse(data);
  } catch {
    throw new Error(
      'Invalid JSON. Choose a file exported by Colorway Builder.',
    );
  }
  const extension = input?.$extensions?.['org.emulsify'];
  const settings = extension?.builder ?? extension ?? input;
  if (settings?.version === 1) {
    if (css) parseThemeFile(source, tokens, { builder: true });
    return convertLegacy(settings);
  }
  const { name, seeds, overrides } = settings ?? {};
  if (
    (!extension && settings?.version !== 2) ||
    typeof name !== 'string' ||
    !seeds ||
    !overrides ||
    typeof overrides !== 'object' ||
    Array.isArray(overrides)
  ) {
    throw new Error('Choose a colorway exported by Colorway Builder.');
  }

  // Local drafts may have an unfinished name. An installable file must not.
  const draft = createColorway({
    name: !css && !extension && !isColorwayName(name) ? 'preview' : name,
    seeds,
    overrides,
    palette: shared,
  });
  if (css) {
    const theme = parseThemeFile(source, reference(name), { builder: true });
    if (
      theme.name !== name ||
      Object.keys(theme.root).length ||
      !matches(theme.themes[name], {
        light: roleProperties(draft.roles, 'light'),
        dark: roleProperties(draft.roles, 'dark'),
      })
    )
      throw new Error(
        'The CSS differs from its saved settings. Open the original export.',
      );
  } else if (extension && !matches(input, draft.file)) {
    throw new Error(
      'The colors differ from the saved settings. Open the original export.',
    );
  }
  return { ...draft.file.$extensions['org.emulsify'], name };
}
