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
  const defaults = {};
  for (const { name, value, tier } of tokens.reference) {
    if (tier === 'hook' && !name.startsWith('--content-width')) continue;
    if (typeof value === 'string' || typeof value === 'number')
      defaults[name] = value;
  }
  const root = {
    ...defaults,
    ...buildThemeDeclarations(draft, tokens),
    ...draft.hooks?.root,
  };
  if (!Object.hasOwn(draft.overrides, '--space-section')) {
    for (const [step, value] of Object.entries(tokens.spacing)) {
      if (step !== 'section' && value === tokens.spacing.section) {
        root['--space-section'] = `var(--space-${step})`;
        break;
      }
    }
  }

  /**
   * Resolves a direct root reference, including a shared spacing token.
   * @param {string} value - CSS value or a direct custom property reference.
   * @returns {string|number} The effective value.
   */
  function dereference(value) {
    const name = /^var\((--[a-z0-9-]+)\)$/u.exec(value)?.[1];
    return root[name] ?? value;
  }
  root['--space-section'] = dereference(root['--space-section']);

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
        '--clr-scheme': variation,
        '--clr-inverse-scheme': inverse,
        '--clr-layer': roles[variation]['layer-1'],
        '--clr-field': roles[variation]['field-1'],
      };
      for (const [role, value] of Object.entries(roles[variation]))
        declarations[`--clr-${role}`] = value;
      for (const [role, value] of Object.entries(roles[inverse]))
        declarations[`--clr-inverse-${role}`] = value;
      const aliases = {};
      const resolved = { ...draft.hooks?.themes?.[name]?.[variation] };
      for (const [role, value] of Object.entries(declarations)) {
        const alias = /^var\((--pal-[a-z0-9-]+)\)$/u.exec(value)?.[1];
        if (alias) aliases[role] = alias;
        resolved[role] = dereference(value);
      }
      themes[name][variation] = resolved;
      paletteAliases[name][variation] = aliases;
    }
  }
  return { root, themes, paletteAliases, defaultTheme };
}
