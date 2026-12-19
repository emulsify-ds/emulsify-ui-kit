/**
 * @file Validates edited Container Colorways and maps roles to CSS and DTCG.
 */

import { isColorwayName } from '../tokens/brand-overlay.mjs';

export const colorwayVariations = ['light', 'dark'];

/**
 * Use the installed label or title-case a draft slug, role or variation.
 * @param {string} slug - Colorway name or token identifier.
 * @param {object} [tokens] - Generated Base tokens for installed colorways.
 * @returns {string} Human-readable label.
 */
export function colorwayLabel(slug, tokens) {
  const label = tokens?.colorways[slug]?.label;
  if (label) return label;
  const words = [];
  for (const word of slug.split('-'))
    words.push(word.charAt(0).toUpperCase() + word.slice(1));
  return words.join(' ');
}

/**
 * List the installed palette properties available as role mappings.
 * @param {object} tokens - Generated Base token data.
 * @returns {string[]} Palette custom properties.
 */
export function colorwayPalette(tokens) {
  const properties = [];
  for (const { name, tier } of tokens.reference) {
    if (tier === 'palette') properties.push(name);
  }
  return properties;
}

/**
 * Return the editable roster, including the installed colorways of a fresh draft.
 * @param {object} settings - Validated builder settings.
 * @param {object} tokens - Generated Base token data.
 * @returns {object[]} Ordered colorway records with their installed source.
 */
export function editableColorways(settings, tokens) {
  if (settings.colorways !== undefined) return settings.colorways;
  const colorways = [];
  for (const name of Object.keys(tokens.colorways))
    colorways.push({ name, source: name });
  return colorways;
}

/**
 * Determine whether the roster requires rebuilding Twig and schema metadata.
 * @param {object} settings - Validated builder settings.
 * @param {object} tokens - Generated Base token data.
 * @returns {boolean} Whether the order, names, or identity of colorways changed.
 */
export function hasColorwayTopologyChange(settings, tokens) {
  if (settings.colorways === undefined) return false;
  const installed = Object.keys(tokens.colorways);
  if (settings.colorways.length !== installed.length) return true;
  for (const [index, { name, source }] of settings.colorways.entries()) {
    if (name !== installed[index] || source !== name) return true;
  }
  return false;
}

/**
 * Reject untrusted nesting before reading an optional role map.
 * @param {*} value - Proposed colorway entry or role map.
 * @returns {boolean} Whether it is a non-array object.
 */
function isMap(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Validate edited names and palette remaps against the installed tokens.
 * @param {object[]|undefined} entries - Proposed Container Colorways.
 * @param {object} tokens - Generated Base token data.
 * @returns {object[]|undefined} Canonical edits, if any.
 */
export function normalizeColorways(entries, tokens) {
  if (entries === undefined) return undefined;
  if (!Array.isArray(entries) || entries.length === 0) {
    throw new Error('Keep at least one Container Colorway.');
  }

  const palette = new Set(colorwayPalette(tokens));
  const names = new Set();
  const colorways = [];
  let changed = false;
  for (const entry of entries) {
    if (!isMap(entry)) throw new Error('Container Colorways must be objects.');
    const { name, source } = entry;
    if (!isColorwayName(name)) {
      throw new Error('Use a unique lowercase slug such as woodland-green.');
    }
    if (names.has(name))
      throw new Error(`Container Colorway ${name} already exists.`);
    if (
      typeof source !== 'string' ||
      !Object.hasOwn(tokens.colorways, source)
    ) {
      throw new Error(
        `Cannot restore ${name} from "${source}". Choose an installed Container Colorway as its source or install it and rebuild the tokens.`,
      );
    }
    for (const key of Object.keys(entry)) {
      if (!['name', 'source', ...colorwayVariations].includes(key)) {
        throw new Error(
          `Unknown setting "${key}" for ${name}. Use light or dark for Container Colorway Variation.`,
        );
      }
    }
    names.add(name);

    const colorway = { name, source };
    for (const variation of colorwayVariations) {
      const mapping = entry[variation];
      if (mapping === undefined) continue;
      if (!isMap(mapping)) {
        throw new Error(`Set ${name} ${variation} roles with a palette map.`);
      }
      const original = tokens.colorwayRoleValues[source][variation];
      const roles = [];
      for (const [role, step] of Object.entries(mapping)) {
        if (!Object.hasOwn(original, role) || !palette.has(step)) {
          throw new Error(
            `Choose a palette color for ${name} ${variation} ${role}.`,
          );
        }
        if (`var(${step})` !== original[role]) roles.push([role, step]);
      }
      if (roles.length) {
        changed = true;
        colorway[variation] = Object.fromEntries(roles.sort());
      }
    }
    colorways.push(colorway);
  }
  return changed || hasColorwayTopologyChange({ colorways }, tokens)
    ? colorways
    : undefined;
}

/**
 * Resolve the colorway roster and all role values while preserving palette references.
 * @param {object} settings - Validated builder settings.
 * @param {object} tokens - Generated Base token data.
 * @returns {object} Colorway order, effective default, and CSS role values.
 */
export function resolvedColorways(settings, tokens) {
  const roster = editableColorways(settings, tokens);
  const colorways = [];
  const values = [];
  let inheritedDefault;
  for (const colorway of roster) {
    const { name, source } = colorway;
    colorways.push(name);
    if (source === tokens.defaultColorway) inheritedDefault ??= name;
    const variations = {};
    for (const variation of colorwayVariations) {
      const roles = { ...tokens.colorwayRoleValues[source][variation] };
      for (const [role, step] of Object.entries(colorway[variation] ?? {})) {
        roles[role] = `var(${step})`;
      }
      variations[variation] = roles;
    }
    values.push([name, variations]);
  }
  const defaultColorway = colorways.includes(tokens.defaultColorway)
    ? tokens.defaultColorway
    : (inheritedDefault ?? colorways[0] ?? '');
  const roleValues = Object.fromEntries(values);
  return { defaultColorway, colorways, roleValues };
}

/**
 * Serialize CSS role changes for names that exist without a token rebuild.
 * @param {object} settings - Validated builder settings.
 * @param {object} tokens - Generated Base token data.
 * @returns {object} Theme-file role remaps by name and variation.
 */
export function colorwayCss(settings, tokens) {
  const colorways = [];
  for (const entry of settings.colorways ?? []) {
    const { name, source } = entry;
    if (name !== source || !Object.hasOwn(tokens.colorways, name)) continue;
    const declarations = { light: {}, dark: {} };
    for (const [index, variation] of colorwayVariations.entries()) {
      const opposite = colorwayVariations[1 - index];
      for (const [role, step] of Object.entries(entry[variation] ?? {})) {
        declarations[variation][`--clr-${role}`] = `var(${step})`;
        declarations[opposite][`--clr-inverse-${role}`] = `var(${step})`;
      }
    }
    if (Object.keys(declarations.light).length)
      colorways.push([name, declarations]);
  }
  return Object.fromEntries(colorways);
}

/**
 * Convert a CSS palette reference to the token source path, retaining literal colors.
 * @param {string} value - Existing CSS role value.
 * @returns {string} DTCG token value.
 */
function roleTokenValue(value) {
  const palette = /^var\(--pal-([a-z0-9-]+)\)$/u.exec(value)?.[1];
  if (!palette) return value;
  const path = palette.replace(/-(?=\d+$)/u, '.');
  return `{palette.${path}}`;
}

/**
 * Write changed roles and complete definitions for new or renamed colorways.
 * @param {object} settings - Validated builder settings.
 * @param {object} tokens - Generated Base token data.
 * @returns {object} DTCG colorway patch, colorway names, and default.
 */
export function colorwayOverlay(settings, tokens) {
  const {
    defaultColorway,
    colorways: colorwayNames,
    roleValues,
  } = resolvedColorways(settings, tokens);
  const colorways = [];
  for (const entry of settings.colorways ?? []) {
    const { name, source } = entry;
    const variations = [];
    for (const variation of colorwayVariations) {
      const roles = roleValues[name][variation];
      const keys =
        name === source
          ? Object.keys(entry[variation] ?? {})
          : Object.keys(roles);
      if (keys.length) {
        const definitions = {};
        for (const role of keys) {
          definitions[role] = {
            $value: roleTokenValue(roles[role]),
            $type: 'color',
          };
        }
        variations.push([variation, definitions]);
      }
    }
    if (variations.length)
      colorways.push([name, Object.fromEntries(variations)]);
  }
  return {
    colorways: Object.fromEntries(colorways),
    colorwayNames,
    defaultColorway,
  };
}
