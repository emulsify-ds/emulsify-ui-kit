/**
 * @file Resolves a Colorway Builder draft for native design-tool exports.
 */

import {
  resolvedColorways,
  colorwayVariations,
} from './colorway-builder-mappings.js';
import {
  buildColorwayDeclarations,
  normalizeColorwaySettings,
} from './colorway-builder-state.js';

/**
 * Collect effective token values and retain the original palette alias names.
 * @param {object} settings - Builder settings to export.
 * @param {object} tokens - Generated Base tokens and metadata.
 * @returns {object} Root tokens, mode values and aliases, and the default colorway.
 */
export function resolveBuilderDesignColorway(settings, tokens) {
  const draft = normalizeColorwaySettings(settings, tokens);
  const root = {};
  for (const { name, value, tier } of tokens.reference) {
    if (tier === 'palette') root[name] = value;
  }
  for (const [name, value] of Object.entries(
    buildColorwayDeclarations(draft, tokens),
  )) {
    if (Object.hasOwn(root, name)) root[name] = value;
  }

  const {
    defaultColorway,
    colorways: names,
    roleValues,
  } = resolvedColorways(draft, tokens);
  const colorways = Object.create(null);
  const paletteAliases = Object.create(null);
  for (const name of names) {
    colorways[name] = {};
    paletteAliases[name] = {};
    for (const [index, variation] of colorwayVariations.entries()) {
      const inverse = colorwayVariations[1 - index];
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
      colorways[name][variation] = resolved;
      paletteAliases[name][variation] = aliases;
    }
  }
  return { root, colorways, paletteAliases, defaultColorway };
}
