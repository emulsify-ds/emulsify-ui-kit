/**
 * @file Checks the Skin Builder download in Storybook and in skin:new.
 */

import {
  skinPackageRules,
  writeSkinSettingsFile,
} from './skin-settings-file.js';
import { shadowLayers } from './skin-token-values.js';

const fields = new Set([
  'name',
  'label',
  'extends',
  'version',
  'tokens',
  'settings',
]);
const slug = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/u;

/**
 * Validate a download against the receiving project's installed skins and hooks.
 * @param {object} file - Parsed .skin.json document.
 * @param {object} context - Generated token and component indexes.
 * @returns {object} The original file, ready to preview or install.
 */
export function validateSkinFile(file, context) {
  if (!file || typeof file !== 'object' || Array.isArray(file))
    throw new Error('Choose a Skin Builder .skin.json file.');
  for (const key of Object.keys(file)) {
    if (!fields.has(key)) throw new Error(`Unknown skin file field "${key}".`);
  }
  const { name, label, extends: parent, version, tokens, settings } = file;
  if (typeof name !== 'string' || !slug.test(name) || name === 'none')
    throw new Error(
      'Use a lowercase skin name starting with a letter, with numbers and single hyphens.',
    );
  if (Object.hasOwn(context.tokens.skins, name))
    throw new Error(`Skin "${name}" already exists. Choose another name.`);
  if (typeof label !== 'string' || !label.trim() || /[\r\n]/u.test(label))
    throw new Error('Enter a single-line skin label.');
  if (
    !['air', 'classic'].includes(parent) ||
    !Object.hasOwn(context.tokens.skins, parent)
  )
    throw new Error('Choose an installed starting skin, Air or Classic.');
  if (!tokens || typeof tokens !== 'object' || Array.isArray(tokens))
    throw new Error('Expected a map of skin tokens.');
  const skinTokens = new Set();
  for (const token of context.tokens.reference) {
    if (token.tier === 'skin') skinTokens.add(token.name);
  }
  for (const property of Object.keys(tokens)) {
    if (!skinTokens.has(property))
      throw new Error(`Unknown skin token ${property}.`);
  }
  // Use the same value and version checks for a download and portable CSS.
  const css = writeSkinSettingsFile(
    { skin: parent, version, root: tokens },
    context,
  );
  if (css.includes('#{'))
    throw new Error('A skin token cannot contain Sass interpolation.');
  skinPackageRules(settings, context);
  return file;
}

/**
 * Writes edits that can be installed in the selected skin's tokens directory.
 * @param {object} overrides - Edited CSS custom properties.
 * @param {Array} reference - Editable skin token reference entries.
 * @returns {string} DTCG token file.
 */
export function exportSkinTokens(overrides, reference) {
  const result = {};
  for (const { name, path, type, description } of reference) {
    if (!Object.hasOwn(overrides, name)) continue;
    let group = result;
    for (const segment of path.slice(0, -1)) group = group[segment] ??= {};
    group[path.at(-1)] = {
      $type: type,
      $value:
        type === 'shadow' ? shadowLayers(overrides[name]) : overrides[name],
      $description: description,
    };
  }
  return `${JSON.stringify(result, null, 2)}\n`;
}
