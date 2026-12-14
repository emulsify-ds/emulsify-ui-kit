/**
 * @file Validates edited section themes and maps roles to CSS and DTCG.
 */

import { isColorwayName } from '../tokens/brand-overlay.mjs';

export const themeVariations = ['light', 'dark'];

/**
 * List the installed palette properties available as role mappings.
 * @param {object} tokens - Generated Base token data.
 * @returns {string[]} Palette custom properties.
 */
export function sectionThemePalette(tokens) {
  const properties = [];
  for (const { name, tier } of tokens.reference) {
    if (tier === 'palette') properties.push(name);
  }
  return properties;
}

/**
 * Return the editable roster, including the installed themes of a fresh draft.
 * @param {object} settings - Validated builder settings.
 * @param {object} tokens - Generated Base token data.
 * @returns {object[]} Ordered theme records with their installed source.
 */
export function editableSectionThemes(settings, tokens) {
  if (settings.sectionThemes !== undefined) return settings.sectionThemes;
  const themes = [];
  for (const name of Object.keys(tokens.colorways))
    themes.push({ name, source: name });
  return themes;
}

/**
 * Determine whether the roster requires rebuilding Twig and schema metadata.
 * @param {object} settings - Validated builder settings.
 * @param {object} tokens - Generated Base token data.
 * @returns {boolean} Whether the order, names, or identity of themes changed.
 */
export function hasSectionThemeTopologyChange(settings, tokens) {
  if (settings.sectionThemes === undefined) return false;
  const installed = Object.keys(tokens.colorways);
  if (settings.sectionThemes.length !== installed.length) return true;
  for (const [index, { name, source }] of settings.sectionThemes.entries()) {
    if (name !== installed[index] || source !== name) return true;
  }
  return false;
}

/**
 * Reject untrusted nesting before reading an optional role map.
 * @param {*} value - Proposed theme entry or role map.
 * @returns {boolean} Whether it is a non-array object.
 */
function isMap(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Validate edited names and palette remaps against the installed tokens.
 * @param {object[]|undefined} sectionThemes - Proposed section theme roster.
 * @param {object} tokens - Generated Base token data.
 * @returns {object[]|undefined} Canonical edits, if any.
 */
export function normalizeSectionThemes(sectionThemes, tokens) {
  if (sectionThemes === undefined) return undefined;
  if (!Array.isArray(sectionThemes) || sectionThemes.length === 0) {
    throw new Error('Keep at least one section theme.');
  }

  const palette = new Set(sectionThemePalette(tokens));
  const names = new Set();
  const themes = [];
  let changed = false;
  for (const entry of sectionThemes) {
    if (!isMap(entry)) throw new Error('Section themes must be objects.');
    const { name, source } = entry;
    if (!isColorwayName(name)) {
      throw new Error('Use a unique lowercase slug such as woodland-green.');
    }
    if (names.has(name))
      throw new Error(`Section theme ${name} already exists.`);
    if (
      typeof source !== 'string' ||
      !Object.hasOwn(tokens.colorways, source)
    ) {
      throw new Error(`Unknown installed source theme for ${name}.`);
    }
    names.add(name);

    const theme = { name, source };
    for (const variation of themeVariations) {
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
        theme[variation] = Object.fromEntries(roles.sort());
      }
    }
    themes.push(theme);
  }
  return changed ||
    hasSectionThemeTopologyChange({ sectionThemes: themes }, tokens)
    ? themes
    : undefined;
}

/**
 * Resolve the theme roster and all role values while preserving palette references.
 * @param {object} settings - Validated builder settings.
 * @param {object} tokens - Generated Base token data.
 * @returns {object} Theme order, effective default, and CSS role values.
 */
export function resolvedSectionThemes(settings, tokens) {
  const roster = editableSectionThemes(settings, tokens);
  const themes = [];
  const values = [];
  let inheritedDefault;
  for (const theme of roster) {
    const { name, source } = theme;
    themes.push(name);
    if (source === tokens.defaultColorway) inheritedDefault ??= name;
    const variations = {};
    for (const variation of themeVariations) {
      const roles = { ...tokens.colorwayRoleValues[source][variation] };
      for (const [role, step] of Object.entries(theme[variation] ?? {})) {
        roles[role] = `var(${step})`;
      }
      variations[variation] = roles;
    }
    values.push([name, variations]);
  }
  const defaultTheme = themes.includes(tokens.defaultColorway)
    ? tokens.defaultColorway
    : (inheritedDefault ?? themes[0]);
  const roleValues = Object.fromEntries(values);
  return { defaultTheme, themes, roleValues };
}

/**
 * Serialize CSS role changes for names that exist without a token rebuild.
 * @param {object} settings - Validated builder settings.
 * @param {object} tokens - Generated Base token data.
 * @returns {object} Theme-file role remaps by name and variation.
 */
export function sectionThemeCss(settings, tokens) {
  const themes = [];
  for (const entry of settings.sectionThemes ?? []) {
    const { name, source } = entry;
    if (name !== source || !Object.hasOwn(tokens.colorways, name)) continue;
    const declarations = { light: {}, dark: {} };
    for (const [index, variation] of themeVariations.entries()) {
      const opposite = themeVariations[1 - index];
      for (const [role, step] of Object.entries(entry[variation] ?? {})) {
        declarations[variation][`--clr-${role}`] = `var(${step})`;
        declarations[opposite][`--clr-inverse-${role}`] = `var(${step})`;
      }
    }
    if (Object.keys(declarations.light).length)
      themes.push([name, declarations]);
  }
  return Object.fromEntries(themes);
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
 * Write changed roles and complete definitions for new or renamed themes.
 * @param {object} settings - Validated builder settings.
 * @param {object} tokens - Generated Base token data.
 * @returns {object} DTCG theme patch, theme names, and default.
 */
export function sectionThemeOverlay(settings, tokens) {
  const {
    defaultTheme,
    themes: themeNames,
    roleValues,
  } = resolvedSectionThemes(settings, tokens);
  const themes = [];
  for (const entry of settings.sectionThemes ?? []) {
    const { name, source } = entry;
    const variations = [];
    for (const variation of themeVariations) {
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
    if (variations.length) themes.push([name, Object.fromEntries(variations)]);
  }
  return {
    colorways: Object.fromEntries(themes),
    colorwayNames: themeNames,
    defaultColorway: defaultTheme,
  };
}
