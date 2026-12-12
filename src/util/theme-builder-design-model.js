/**
 * @file Resolves a Theme Builder draft for native design-tool exports.
 */

import {
  resolvedSectionThemes,
  themeVariations,
} from './theme-builder-section-themes.js';
import {
  buildThemeDeclarations,
  normalizeThemeSettings,
} from './theme-builder-state.js';

/**
 * Collect effective token values and retain the original palette alias names.
 * @param {object} settings - Builder settings to export.
 * @param {object} tokens - Generated Base tokens and metadata.
 * @returns {object} Root tokens, mode values and aliases, and the default theme.
 */
export function resolveBuilderDesignTheme(settings, tokens) {
  const draft = normalizeThemeSettings(settings, tokens);
  const root = {};
  for (const { name, value, tier } of tokens.reference) {
    if (tier === 'palette') root[name] = value;
  }
  for (const [name, value] of Object.entries(
    buildThemeDeclarations(draft, tokens),
  )) {
    if (Object.hasOwn(root, name)) root[name] = value;
  }

  const {
    defaultTheme,
    themes: names,
    roleValues,
  } = resolvedSectionThemes(draft, tokens);
  const themes = Object.create(null);
  const paletteAliases = Object.create(null);
  for (const name of names) {
    themes[name] = {};
    paletteAliases[name] = {};
    for (const [index, variation] of themeVariations.entries()) {
      const inverse = themeVariations[1 - index];
      const roles = roleValues[name];
      const declarations = {
        '--clr-layer': roles[variation]['layer-1'],
        '--clr-field': roles[variation]['field-1'],
      };
      for (const [role, value] of Object.entries(roles[variation]))
        declarations[`--clr-${role}`] = value;
      for (const [role, value] of Object.entries(roles[inverse]))
        declarations[`--clr-inverse-${role}`] = value;
      const aliases = {};
      const resolved = {};
      for (const [role, value] of Object.entries(declarations)) {
        const alias = /^var\((--pal-[a-z0-9-]+)\)$/u.exec(value)?.[1];
        if (alias) aliases[role] = alias;
        resolved[role] = root[alias] ?? value;
      }
      themes[name][variation] = resolved;
      paletteAliases[name][variation] = aliases;
    }
  }
  return { root, themes, paletteAliases, defaultTheme };
}
