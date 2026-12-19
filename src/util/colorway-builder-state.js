/**
 * @file Validates Colorway Builder settings and resolves their CSS token overrides.
 */

import { buildRamp, parseColor, toHex } from './color.js';
import { normalizeColorways } from './colorway-builder-mappings.js';

export const rampFamilies = ['brand', 'accent', 'neutral', 'support'];
export const rampToken = new RegExp(
  '^--pal-(?:' + rampFamilies.join('|') + ')-\\d+$',
  'u',
);
const statusToken = /^--pal-(?:success|info|warning|error(?:-dark)?)$/u;

/**
 * Return the editable root tokens and their default values.
 *
 * @param {object} tokens - Generated Base token data.
 * @returns {object} Editable palette and status colors.
 */
export function colorwayBuilderDefaults(tokens) {
  const defaults = {};
  for (const { name, value } of tokens.reference) {
    if (rampToken.test(name) || statusToken.test(name))
      defaults[name] = String(value);
  }
  return defaults;
}

/**
 * Read one ramp in step order from the generated token reference.
 *
 * @param {object} defaults - Editable token values keyed by CSS property.
 * @param {string} family - Palette ramp family.
 * @returns {object} CSS colors keyed by their numeric palette steps.
 */
export function colorwayBuilderRamp(defaults, family) {
  const prefix = `--pal-${family}-`;
  const steps = [];
  for (const [name, value] of Object.entries(defaults)) {
    if (name.startsWith(prefix)) steps.push([name.slice(prefix.length), value]);
  }
  return Object.fromEntries(steps);
}

/**
 * Check an imported settings object before using its properties.
 *
 * @param {*} value - Proposed settings or a nested map.
 * @returns {boolean} Whether it is a non-array object.
 */
function isMap(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Validate and canonicalize settings for local preview, persistence, and export.
 *
 * @param {object} settings - Editable Colorway Builder state.
 * @param {object} tokens - Generated Base token data.
 * @returns {object} Validated state with compatible defaults for omitted controls.
 */
export function normalizeColorwaySettings(settings, tokens) {
  if (!isMap(settings)) throw new Error('Colorway settings must be an object.');
  for (const key of Object.keys(settings)) {
    if (
      !['name', 'seeds', 'exactSeed', 'overrides', 'colorways'].includes(key)
    ) {
      throw new Error(
        `Unknown Colorway Builder setting "${key}". Remove it or import a fresh export.`,
      );
    }
  }
  const {
    name = 'Custom Colorway',
    seeds = {},
    exactSeed = true,
    overrides = {},
  } = settings;
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    name.length > 100 ||
    /[\r\n]|\*\//u.test(name)
  ) {
    throw new Error('Enter a draft name of up to 100 characters.');
  }
  if (typeof exactSeed !== 'boolean' || !isMap(seeds) || !isMap(overrides)) {
    throw new Error('Check the seed option and use named color overrides.');
  }
  const defaults = colorwayBuilderDefaults(tokens);
  const canonicalSeeds = {};
  for (const [family, seed] of Object.entries(seeds)) {
    if (!rampFamilies.includes(family) || typeof seed !== 'string') {
      throw new Error(`Unknown color seed ${family}.`);
    }
    if (!Object.keys(colorwayBuilderRamp(defaults, family)).length) {
      throw new Error(
        `Install the ${family} ramp and rebuild the tokens before editing this palette.`,
      );
    }
    canonicalSeeds[family] = toHex(parseColor(seed));
  }
  const canonicalOverrides = {};
  for (const [token, value] of Object.entries(overrides)) {
    if (!Object.hasOwn(defaults, token))
      throw new Error(`Unknown Colorway Builder token ${token}.`);
    if (typeof value !== 'string')
      throw new Error(`Enter a valid color for ${token}.`);
    canonicalOverrides[token] = toHex(parseColor(value));
  }
  const colorways = normalizeColorways(settings.colorways, tokens);
  return {
    name: name.trim(),
    seeds: canonicalSeeds,
    exactSeed,
    overrides: canonicalOverrides,
    ...(colorways && { colorways }),
  };
}

/**
 * Resolve a validated draft to its changed root declarations.
 *
 * @param {object} settings - Colorway Builder state.
 * @param {object} tokens - Generated Base token data.
 * @returns {object} Changed CSS custom properties keyed by token name.
 */
export function buildColorwayDeclarations(settings, tokens) {
  const { seeds, exactSeed, overrides } = normalizeColorwaySettings(
    settings,
    tokens,
  );
  const defaults = colorwayBuilderDefaults(tokens);
  const declarations = {};
  for (const [family, seed] of Object.entries(seeds)) {
    const ramp = buildRamp(seed, colorwayBuilderRamp(defaults, family), {
      lockSeed: exactSeed,
    });
    for (const [step, color] of Object.entries(ramp))
      declarations[`--pal-${family}-${step}`] = color;
  }
  for (const [name, value] of Object.entries(overrides))
    declarations[name] = value;
  for (const [name, value] of Object.entries(declarations)) {
    if (value === defaults[name]) delete declarations[name];
  }
  return declarations;
}
