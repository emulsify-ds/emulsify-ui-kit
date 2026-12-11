/**
 * @file Validates Theme Builder settings and resolves their CSS token overrides.
 */

import { buildRamp, parseColor, toHex } from './color.js';
import { normalizeThemeHooks } from './theme-builder-hook-values.js';
import { normalizeSectionThemes } from './theme-builder-section-themes.js';

const rampFamilies = ['brand', 'accent', 'neutral'];
const paletteToken =
  /^--pal-(?:(?:brand|accent|neutral)-\d+|success|info|warning|error(?:-dark)?)$/u;
const spaceStep = /^--space-\d+$/u;
const lengthToken =
  /^(?:--r-(?:sm|md|lg)|--bw-(?:sm|md|lg|focus)|--focus-offset|--space-(?:section|\d+)|--content-width(?:-narrow|-wide|-full)?)$/u;
const length = /^(-?(?:\d+\.?\d*|\.\d+))(px|rem|em|%)?$/iu;
const fontStack =
  /^(?:[\p{L}\p{N}_ -]+|'[\p{L}\p{N}_ .-]+'|"[\p{L}\p{N}_ .-]+")(?:\s*,\s*(?:[\p{L}\p{N}_ -]+|'[\p{L}\p{N}_ .-]+'|"[\p{L}\p{N}_ .-]+"))*$/u;
const duration = /^(\d+\.?\d*|\.\d+)(ms|s)$/iu;
const cssNumber = '-?(?:\\d+\\.?\\d*|\\.\\d+)';
const bezier = new RegExp(
  `^cubic-bezier\\(\\s*(${cssNumber})\\s*,\\s*(${cssNumber})\\s*,\\s*(${cssNumber})\\s*,\\s*(${cssNumber})\\s*\\)$`,
  'u',
);

/**
 * Return the editable root tokens and their default values.
 *
 * @param {object} tokens - Generated Base token data.
 * @returns {object} Broader project defaults with the controls this builder edits.
 */
export function themeBuilderDefaults(tokens) {
  const entries = [];
  for (const { name, value } of tokens.reference) {
    if (
      paletteToken.test(name) ||
      lengthToken.test(name) ||
      name.startsWith('--fw-') ||
      [
        '--ff-body',
        '--ff-heading',
        '--mo-duration',
        '--mo-easing',
        '--mo-easing-enter',
      ].includes(name)
    ) {
      entries.push([name, String(value)]);
    }
  }
  return Object.fromEntries(entries);
}

/**
 * Read one ramp in step order from the generated token reference.
 *
 * @param {object} defaults - Editable token values keyed by CSS property.
 * @param {string} family - Brand, accent, or neutral ramp.
 * @returns {object} CSS colors keyed by their numeric palette steps.
 */
export function themeBuilderRamp(defaults, family) {
  const prefix = `--pal-${family}-`;
  const steps = [];
  for (const [name, value] of Object.entries(defaults)) {
    if (name.startsWith(prefix)) steps.push([name.slice(prefix.length), value]);
  }
  return Object.fromEntries(steps);
}

/**
 * Check that a length preserves its CSS meaning across browsers and token builds.
 *
 * @param {string} name - Edited CSS custom property.
 * @param {string} value - Proposed length or section-spacing reference.
 * @param {object} defaults - Editable kit defaults.
 * @returns {boolean} Whether the value is supported.
 */
function isLength(name, value, defaults) {
  const reference = /^var\((--space-\d+)\)$/u.exec(value);
  if (name === '--space-section' && reference) {
    return Object.hasOwn(defaults, reference[1]);
  }
  const match = length.exec(value);
  if (!match) return false;
  const amount = Number(match[1]);
  const unit = match[2];
  return (
    Number.isFinite(amount) &&
    (amount >= 0 || name === '--focus-offset') &&
    (Boolean(unit) || amount === 0) &&
    (unit !== '%' ||
      name.startsWith('--content-width') ||
      name.startsWith('--r-'))
  );
}

/**
 * Check a CSS easing without access to the document.
 *
 * @param {string} value - Proposed easing curve.
 * @returns {boolean} Whether it is a standard keyword or a supported curve.
 */
function isEasing(value) {
  if (/^(?:linear|ease(?:-in|-out|-in-out)?|step-(?:start|end))$/u.test(value))
    return true;
  const curve = bezier.exec(value);
  if (curve) {
    const [, x1, y1, x2, y2] = curve.map(Number);
    return (
      x1 >= 0 &&
      x1 <= 1 &&
      x2 >= 0 &&
      x2 <= 1 &&
      Number.isFinite(y1) &&
      Number.isFinite(y2)
    );
  }
  const steps =
    /^steps\(\s*([1-9]\d*)\s*(?:,\s*(jump-start|jump-end|jump-none|jump-both|start|end)\s*)?\)$/u.exec(
      value,
    );
  return Boolean(steps) && (steps[2] !== 'jump-none' || Number(steps[1]) > 1);
}

/**
 * Canonicalize an individual supported CSS value or reject an invalid value.
 *
 * @param {string} name - Editable token name.
 * @param {string|number} input - Value entered in the builder or loaded from a theme.
 * @param {object} defaults - Editable kit defaults.
 * @returns {string} Canonical CSS value.
 */
function normalizeValue(name, input, defaults) {
  const value =
    typeof input === 'string' || typeof input === 'number'
      ? String(input).trim()
      : '';
  if (value.length > 300)
    throw new Error(`${name} has a value longer than 300 characters.`);
  if (paletteToken.test(name)) return toHex(parseColor(value));
  if (lengthToken.test(name) && isLength(name, value, defaults)) return value;
  if (name.startsWith('--ff-') && fontStack.test(value)) return value;
  if (
    name.startsWith('--fw-') &&
    /^\d+(?:\.\d+)?$/u.test(value) &&
    Number(value) >= 1 &&
    Number(value) <= 1000
  )
    return value;
  const time = duration.exec(value);
  if (name === '--mo-duration' && time && Number.isFinite(Number(time[1])))
    return value;
  if (name.startsWith('--mo-easing') && isEasing(value)) return value;
  throw new Error(`Enter a valid value for ${name}.`);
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
 * @param {object} settings - Editable Theme Builder state.
 * @param {object} tokens - Generated Base token data.
 * @returns {object} Validated state with compatible defaults for omitted controls.
 */
export function normalizeThemeSettings(settings, tokens) {
  if (!isMap(settings)) throw new Error('Theme settings must be an object.');
  const {
    name = 'Custom Theme',
    seeds = {},
    exactSeed = true,
    spacingScale = 1,
    overrides = {},
  } = settings;
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    name.length > 100 ||
    /[\r\n]|\*\//u.test(name)
  ) {
    throw new Error('Enter a theme name of up to 100 characters.');
  }
  if (
    typeof exactSeed !== 'boolean' ||
    typeof spacingScale !== 'number' ||
    spacingScale < 0.25 ||
    spacingScale > 4 ||
    !Number.isFinite(spacingScale) ||
    !isMap(seeds) ||
    !isMap(overrides)
  ) {
    throw new Error(
      'Check the seed option and use a spacing factor between 0.25 and 4.',
    );
  }
  const canonicalSeeds = {};
  for (const [family, seed] of Object.entries(seeds)) {
    if (!rampFamilies.includes(family) || typeof seed !== 'string') {
      throw new Error(`Unknown color seed ${family}.`);
    }
    canonicalSeeds[family] = toHex(parseColor(seed));
  }
  const defaults = themeBuilderDefaults(tokens);
  const canonicalOverrides = {};
  for (const [token, value] of Object.entries(overrides)) {
    if (!Object.hasOwn(defaults, token))
      throw new Error(`Unknown Theme Builder token ${token}.`);
    canonicalOverrides[token] = normalizeValue(token, value, defaults);
  }
  const sectionThemes = normalizeSectionThemes(settings.sectionThemes, tokens);
  const themeNames = [];
  for (const { name: themeName } of sectionThemes ?? [])
    themeNames.push(themeName);
  const hooks = normalizeThemeHooks(
    settings.hooks,
    tokens,
    sectionThemes ? themeNames : undefined,
  );
  return {
    name: name.trim(),
    seeds: canonicalSeeds,
    exactSeed,
    spacingScale,
    overrides: canonicalOverrides,
    ...(hooks && { hooks }),
    ...(sectionThemes && { sectionThemes }),
  };
}

/**
 * Resolve a validated theme to its changed root declarations.
 *
 * @param {object} settings - Theme Builder state.
 * @param {object} tokens - Generated Base token data.
 * @returns {object} Changed CSS custom properties keyed by token name.
 */
export function buildThemeDeclarations(settings, tokens) {
  const { seeds, exactSeed, spacingScale, overrides } = normalizeThemeSettings(
    settings,
    tokens,
  );
  const defaults = themeBuilderDefaults(tokens);
  const declarations = {};
  for (const [family, seed] of Object.entries(seeds)) {
    const ramp = buildRamp(seed, themeBuilderRamp(defaults, family), {
      lockSeed: exactSeed,
    });
    for (const [step, color] of Object.entries(ramp))
      declarations[`--pal-${family}-${step}`] = color;
  }
  if (spacingScale !== 1) {
    for (const [name, value] of Object.entries(defaults)) {
      if (!spaceStep.test(name)) continue;
      const match = length.exec(value);
      if (!match) throw new Error(`Set ${name} to a length before scaling it.`);
      declarations[name] =
        `${Number((Number(match[1]) * spacingScale).toFixed(6))}${match[2] ?? ''}`;
    }
  }
  for (const [name, value] of Object.entries(overrides))
    declarations[name] = value;
  for (const [name, value] of Object.entries(declarations)) {
    // Keep a literal section rhythm when changing the spacing it normally follows.
    if (name === '--space-section' && spacingScale !== 1) continue;
    if (value === defaults[name]) delete declarations[name];
  }
  return declarations;
}
