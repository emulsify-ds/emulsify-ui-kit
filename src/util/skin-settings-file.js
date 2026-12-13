/**
 * @file Shares the portable skin settings format between the checker and preview.
 */

import { tokenTypeMatches } from './skin-token-values.js';
import {
  readCustomPropertyBlocks,
  suggestName,
  writeCustomPropertyRule,
} from './theme-file.js';

const header = /^\/\*\s*emulsify-skin-settings:\s*([\s\S]*?)\*\//u;
const property = /^--[a-z][a-z0-9-]*$/u;
const skinSlug = /^[a-z][a-z0-9-]*$/u;
const version = /^\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/u;
const densityToken =
  /^(?:--space-(?:\d+|section)|--content-width(?:-narrow|-wide|-full)?)$/u;
const paintName =
  /-(?:color|background|foreground|backdrop|accent|fill|stroke)(?:-|$)/u;
const geometricName = /-(?:image|position|size|repeat)(?:-|$)/u;
const paintFallback = /^(?:var|color-mix)\(.*\bvar\(\s*--clr-|^var\(\s*--clr-/u;
const assetValue = /\b(?:url|src|image|(?:-webkit-)?image-set)\s*\(/iu;
const lensFragments = new Map([
  ['--glass-lens', 'url(#emulsify-lens)'],
  ['--glass-lens-large', 'url(#emulsify-lens-large)'],
]);
const roleCall = /^var\(\s*(--clr-[a-z0-9-]+)\s*\)$/u;
const mixSpace =
  /^(?:srgb(?:-linear)?|display-p3(?:-linear)?|a98-rgb|prophoto-rgb|rec2020|lab|oklab|xyz(?:-d(?:50|65))?|(?:hsl|hwb|lch|oklch)(?:\s+(?:shorter|longer|increasing|decreasing)\s+hue)?)$/iu;
const draftKey = 'emulsify-skin-settings-draft';
const drafts = new WeakMap();

export const skinSettingsChange = 'emulsify:skin-settings-change';

/**
 * Reports whether a metadata value can contain named settings.
 * @param {*} value - Proposed metadata or settings object.
 * @returns {boolean} Whether the value is a non-array object.
 */
function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Accepts documented hook names outside the kit's reserved colour namespaces.
 * @param {*} name - Name from a component index or skin package.
 * @returns {boolean} Whether it can name an editable hook.
 */
function publicHookName(name) {
  return (
    typeof name === 'string' &&
    property.test(name) &&
    !/^--(?:pal|clr|local)-/u.test(name)
  );
}

/**
 * Finds permitted token and hook names in the current installation.
 * @param {object} context - Generated token and component indexes.
 * @param {object} context.tokens - Token reference and installed skins.
 * @param {object} [context.components] - Component and layout index.
 * @returns {Map<string, string|null>} Names mapped to their required type, if any.
 */
function allowedProperties({ tokens, components }) {
  const names = new Map();
  for (const { name, tier, type } of tokens.reference) {
    if (property.test(name) && (tier === 'skin' || densityToken.test(name)))
      names.set(name, tier === 'skin' ? type : null);
  }
  // Content widths are foundation settings even when Layout is not installed.
  for (const name of [
    '--content-width',
    '--content-width-narrow',
    '--content-width-wide',
    '--content-width-full',
  ])
    names.set(name, null);

  for (const entry of [
    ...(components?.components ?? []),
    ...(components?.layouts ?? []),
  ]) {
    for (const [name, fallback] of Object.entries(
      entry.styling?.customProperties ?? {},
    )) {
      if (!publicHookName(name)) continue;
      let takesColor =
        names.get(name) === 'color' ||
        (paintName.test(name) && !geometricName.test(name));
      for (const value of [fallback].flat()) {
        if (typeof value === 'string' && paintFallback.test(value))
          takesColor = true;
      }
      names.set(name, names.get(name) ?? (takesColor ? 'color' : null));
    }
  }
  for (const { hooks = [] } of Object.values(tokens.skins ?? {})) {
    for (const hook of hooks) {
      const { name, type } =
        typeof hook === 'string' ? { name: hook } : (hook ?? {});
      if (!publicHookName(name)) continue;
      const takesColor = type
        ? type === 'color'
        : paintName.test(name) && !geometricName.test(name);
      names.set(name, names.get(name) ?? (takesColor ? 'color' : null));
    }
  }
  return names;
}

/**
 * Validates a direct role reference or a colour mix with roles and neutral inks.
 * @param {string} value - Proposed colour hook value.
 * @param {Set<string>} roles - Installed colour role names.
 * @returns {boolean} Whether the value stays independent of the palette.
 */
function usesRoles(value, roles) {
  if (roles.has(value.match(roleCall)?.[1])) return true;
  const mix = /^color-mix\(\s*in\s+([^,]+),\s*([^,]+),\s*([^,]+)\s*\)$/iu.exec(
    value,
  );
  if (!mix || !mixSpace.test(mix[1].trim())) return false;

  let hasRole = false;
  let hasWeight = false;
  for (const stop of mix.slice(2)) {
    const [, ink, weight] =
      /^(.*?)(?:\s+((?:\d+\.?\d*|\.\d+)%)\s*)?$/u.exec(stop.trim()) ?? [];
    if (!ink || (weight && Number.parseFloat(weight) > 100)) return false;
    if (!weight || Number.parseFloat(weight) > 0) hasWeight = true;
    if (roles.has(ink.match(roleCall)?.[1])) hasRole = true;
    else if (!/^(?:transparent|currentColor)$/iu.test(ink)) return false;
  }
  return hasRole && hasWeight;
}

/**
 * Reads a portable skin settings file and validates its declarations.
 * @param {string} css - Skin settings CSS with its metadata comment.
 * @param {object} context - Generated indexes for allowed declarations.
 * @param {object} context.tokens - Token reference and installed skins.
 * @param {object} [context.components] - Component and layout index.
 * @returns {object} Skin, kit version, tool state, and root declarations.
 */
export function parseSkinSettingsFile(css, { tokens, components }) {
  const source = css.trimStart();
  const match = source.match(header);
  if (!match) throw new Error('Expected an emulsify-skin-settings header.');
  let metadata;
  try {
    metadata = JSON.parse(match[1]);
  } catch {
    throw new Error('The emulsify-skin-settings header must contain JSON.');
  }
  if (
    !isRecord(metadata) ||
    typeof metadata.skin !== 'string' ||
    !skinSlug.test(metadata.skin) ||
    typeof metadata.version !== 'string' ||
    !version.test(metadata.version) ||
    !isRecord(metadata.settings)
  )
    throw new Error(
      'The skin settings header requires a skin slug, UI Kit version, and settings object.',
    );

  const names = allowedProperties({ tokens, components });
  const roles = new Set();
  for (const { name, tier } of tokens.reference) {
    if (
      tier === 'role' &&
      name.startsWith('--clr-') &&
      !name.endsWith('-scheme')
    )
      roles.add(name);
  }
  const rules = readCustomPropertyBlocks(source.slice(match[0].length), true);
  if (rules.length === 0)
    throw new Error('The skin settings file requires a :root rule.');
  const root = {};
  for (const [selector, declarations] of rules) {
    if (selector !== ':root')
      throw new Error(
        `Unsupported skin settings selector: ${selector}. Use :root.`,
      );
    for (const [name, value] of Object.entries(declarations)) {
      if (!names.has(name)) {
        throw new Error(
          `Unknown skin token or hook ${name}.${suggestName(name, names.keys())}`,
        );
      }
      if (Object.hasOwn(root, name))
        throw new Error(`Duplicate declaration for ${name}.`);
      if (assetValue.test(value) && lensFragments.get(name) !== value)
        throw new Error(`${name} requires a CSS value without asset URLs.`);
      const type = names.get(name);
      if (type === 'color' && !usesRoles(value, roles)) {
        throw new Error(
          `${name} requires a colour role, or a color-mix() with roles, transparent, or currentColor.`,
        );
      }
      if (type && type !== 'color' && !tokenTypeMatches(type, value)) {
        throw new Error(`${name} requires a valid ${type} value.`);
      }
      root[name] = value;
    }
  }
  return {
    skin: metadata.skin,
    version: metadata.version,
    settings: metadata.settings,
    root,
  };
}

/**
 * Writes the same validated settings CSS the checker and importer accept.
 * @param {object} draft - File metadata and root overrides.
 * @param {string} draft.skin - Skin slug the file was made for.
 * @param {string} draft.version - UI Kit version.
 * @param {object} [draft.settings] - Tool state for re-import.
 * @param {object} [draft.root] - Unlayered custom property declarations.
 * @param {object} context - Token and component indexes for validation.
 * @returns {string} Portable settings CSS.
 */
export function writeSkinSettingsFile(
  { skin, version: kitVersion, settings = {}, root = {} },
  context,
) {
  const json = JSON.stringify({
    skin,
    version: kitVersion,
    settings,
  }).replaceAll('*/', '*\\u002f');
  const css = `/* emulsify-skin-settings: ${json} */\n\n${writeCustomPropertyRule(':root', root)}\n`;
  parseSkinSettingsFile(css, context);
  return css;
}

/**
 * Reads a validated Storybook draft even when local storage is unavailable.
 * @param {Window} view - The Storybook preview window.
 * @param {object} context - Token and component indexes for validation.
 * @returns {object|undefined} Parsed metadata and stylesheet, if available.
 */
export function readSkinSettingsDraft(view, context) {
  try {
    const css = drafts.get(view) ?? view.localStorage.getItem(draftKey);
    if (css) return { ...parseSkinSettingsFile(css, context), css };
  } catch {
    // A blocked store or a draft saved against older tokens must not stop previews.
  }
  return undefined;
}

/**
 * Saves a validated draft and updates any active Custom settings style.
 * @param {Window} view - The Storybook preview window.
 * @param {string} css - An exported settings stylesheet.
 * @param {object} context - Token and component indexes for validation.
 */
export function writeSkinSettingsDraft(view, css, context) {
  parseSkinSettingsFile(css, context);
  drafts.set(view, css);
  try {
    view.localStorage.setItem(draftKey, css);
  } catch {
    // The current preview still works with in-memory settings.
  }
  view.dispatchEvent(new view.Event(skinSettingsChange));
}
