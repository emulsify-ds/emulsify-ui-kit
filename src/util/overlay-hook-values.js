/**
 * @file Validates documented component hooks in project token overlays.
 */

/**
 * Validate colorway-scoped hooks and adapt them to the current theme file renderer.
 * @param {object} hooks - Hook values by scope.
 * @param {object} tokens - Generated token reference and colorways.
 * @param {string[]} [colorwayNames] - Colorway names permitted in the overlay.
 * @returns {object|undefined} Normalized nonempty scopes.
 */
export function normalizeOverlayHooks(
  hooks,
  tokens,
  colorwayNames = Object.keys(tokens.colorways),
) {
  if (hooks === undefined) return undefined;
  const names = new Set();
  for (const { tier, name } of tokens.reference) {
    if (tier === 'hook') names.add(name);
  }

  /**
   * Check an object before reading imported settings.
   * @param {*} value - Proposed scope or declarations.
   * @returns {Array} Its key-value pairs.
   */
  function entries(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error('Hook settings must use named scopes and declarations.');
    }
    return Object.entries(value);
  }

  /**
   * Validate each CSS declaration without asset URLs.
   * @param {object} values - Proposed hook values.
   * @returns {object} Valid declarations.
   */
  function declarations(values) {
    const result = {};
    for (const [name, text] of entries(values)) {
      if (!names.has(name)) throw new Error(`Unknown component hook ${name}.`);
      const value = typeof text === 'string' && text.trim();
      if (
        !value ||
        value.length > 300 ||
        /[{};!\\<>@\r\n]|\/\*|\b(?:url|src|image|(?:-webkit-)?image-set)\s*\(/iu.test(
          value,
        )
      ) {
        throw new Error(`Enter a CSS value without asset URLs for ${name}.`);
      }
      result[name] = value;
    }
    return result;
  }

  const result = {};
  entries(hooks);
  const root = hooks.root === undefined ? {} : declarations(hooks.root);
  if (Object.keys(root).length) result.root = root;
  const colorways = Object.create(null);
  for (const [colorway, variations] of entries(hooks.colorways ?? {})) {
    if (!colorwayNames.includes(colorway))
      throw new Error(`Unknown hook colorway ${colorway}.`);
    for (const [variation, values] of entries(variations)) {
      if (!['light', 'dark'].includes(variation))
        throw new Error(`Unknown colorway variation ${variation}.`);
      const scope = declarations(values);
      if (Object.keys(scope).length)
        (colorways[colorway] ??= {})[variation] = scope;
    }
  }
  if (Object.keys(colorways).length) result.themes = colorways;
  return Object.keys(result).length ? result : undefined;
}
