/**
 * @file Builds a single portable colorway for the editor and installed commands.
 */

import { isColorwayName } from '../tokens/brand-overlay.mjs';
import { buildRamp, contrastRatio, parseColor, toHex } from './color.js';
import { contrastPairs } from './contrast-rules.js';

export { isColorwayName };

export const defaultSeeds = {
  primary: '#007fb6',
  secondary: '#426391',
  accent: '#ffa705',
  neutral: '#3e525b',
  support: '#ae259e',
};

// System-only projects have no shared palette until a colorway is added.
export const defaultPalette = {
  white: '#ffffff',
  black: '#000000',
  success: '#337b32',
  info: '#16bdde',
  warning: '#f6c40f',
  error: '#bd1919',
  'error-dark': '#d80f0f',
};

// A fixed lightness scale keeps the generated colors independent of installed
// ramps. Add black and white separately so locking a seed never replaces them.
const reference = {
  50: '#fafafa',
  100: '#f2f2f2',
  150: '#e6e6e6',
  200: '#d9d9d9',
  300: '#c1c1c1',
  400: '#a4a4a4',
  500: '#949494',
  600: '#727272',
  700: '#585858',
  800: '#404040',
  850: '#323232',
  900: '#252525',
  950: '#151515',
};

const variations = ['light', 'dark'];
const textureOpacity = { light: 0.2, dark: 0.12 };
// Include the field and texture combinations in the kit's colorway tests.
const checksByRole = [
  ...contrastPairs,
  ['focus', 'field-1', 3],
  ['focus', 'field-2', 3],
];
const recipe = {
  body: ['neutral', 950, 50],
  heading: ['neutral', 900, 0],
  background: ['neutral', 50, 900],
  'layer-1': ['neutral', 100, 850],
  'layer-2': ['neutral', 150, 800],
  'field-1': ['neutral', 100, 850],
  'field-2': ['neutral', 0, 800],
  border: ['primary', 600, 400],
  primary: ['primary', 500, 300],
  secondary: ['secondary', 700, 200],
  link: ['primary', 700, 200],
  'link-hover': ['primary', 900, 50],
  focus: ['primary', 800, 300],
  highlight: ['support', 600, 400],
  'highlight-text': ['support', 700, 200],
  signal: ['accent', 500, 500],
  'signal-text': ['accent', 700, 200],
  deep: ['support', 950, 950],
  'deep-highlight': ['support', 850, 850],
};
export const roleRamps = {};
export const roleSteps = {};
for (const [role, [family, light, dark]] of Object.entries(recipe)) {
  roleRamps[role] = family;
  roleSteps[role] = [String(light), String(dark)];
}

/**
 * Derive the toolbar label from a file name.
 * @param {string} name - Colorway slug.
 * @returns {string} Label with each word capitalized.
 */
export function colorwayLabel(name) {
  const words = [];
  for (const word of name.split('-'))
    words.push(word.charAt(0).toUpperCase() + word.slice(1));
  return words.join(' ');
}

/**
 * Mix the texture with a surface as it will paint in sRGB.
 * @param {string} surface - Opaque background.
 * @param {object} texture - Primary channels and alpha.
 * @returns {string} Hex color at a fully painted point on the texture.
 */
function blend(surface, texture) {
  const rgb = parseColor(surface);
  for (const [i, channel] of texture.channels.entries())
    rgb[i] += (channel - rgb[i]) * texture.alpha;
  return toHex(rgb);
}

/**
 * Find the closest step that meets every check for this use of the ramp.
 * @param {object} ramp - Ordered step colors.
 * @param {string} requested - Preferred step.
 * @param {Array} checks - Other colors and minimum ratios.
 * @param {object} [texture] - Texture when choosing a background.
 * @returns {string} Passing step number.
 */
function nearest(ramp, requested, checks, texture) {
  let best;
  let distance = Infinity;
  candidates: for (const [step, value] of Object.entries(ramp)) {
    const delta = Math.abs(step - requested);
    if (delta >= distance) continue;
    for (const [other, minimum] of checks) {
      if (contrastRatio(value, other) < minimum) continue candidates;
      if (texture && contrastRatio(blend(value, texture), other) < minimum)
        continue candidates;
    }
    best = step;
    distance = delta;
    if (!delta) break;
  }
  if (!best) throw new Error('No color step satisfies every contrast check.');
  return best;
}

/**
 * Select backgrounds first. The darkest or lightest ink must work on every
 * chosen surface, even when the user fine-tunes a layer to the opposite end.
 * @param {object} ramps - Colorway-owned steps.
 * @param {object} steps - Requested step per variation and role, updated in place.
 */
function adjustContrast(ramps, steps) {
  const checks = { light: {}, dark: {} };
  for (const variation of variations) {
    const group = steps[variation];
    const texture = {
      channels: parseColor(ramps.primary[group.primary]),
      alpha: textureOpacity[variation],
    };
    const surfaces = {};
    for (const [ink, surface, minimum, mode = variation] of checksByRole) {
      if (ink === 'on-error') continue;
      if (!surfaces[surface]) {
        const ramp = ramps[roleRamps[surface]];
        const textured = ['background', 'layer-1', 'layer-2'].includes(surface);
        const endpoint = mode === 'dark' ? '#fff' : '#000';
        group[surface] = nearest(
          ramp,
          group[surface],
          [[endpoint, 4.5]],
          textured ? texture : undefined,
        );
        const color = ramp[group[surface]];
        surfaces[surface] = [color];
        if (textured) surfaces[surface].push(blend(color, texture));
      }
      for (const sample of surfaces[surface]) {
        (checks[mode][ink] ??= []).push([sample, minimum]);
        if (ink === 'body' && !surface.startsWith('deep'))
          (checks[mode].secondary ??= []).push([sample, minimum]);
      }
    }
  }
  // Dark body, heading and link must pass on both sets of deep surfaces.
  for (const mode of variations) {
    for (const [role, pairs] of Object.entries(checks[mode])) {
      steps[mode][role] = nearest(
        ramps[roleRamps[role]],
        steps[mode][role],
        pairs,
      );
    }
  }
}

/**
 * Wrap a single DTCG color.
 * @param {string} value - Literal or reference.
 * @param {string} description - Purpose in the token reference.
 * @returns {object} Token definition.
 */
function color(value, description) {
  return { $type: 'color', $value: value, $description: description };
}

/**
 * Resolve the same source used by the live preview and the token build.
 * @param {object} options - Draft and installed state.
 * @param {string} options.name - New colorway slug.
 * @param {object} [options.seeds] - Opaque CSS colors keyed by family.
 * @param {object} [options.overrides] - Preferred steps keyed by variation and role.
 * @param {object} [options.palette] - Installed shared colors keyed by CSS property.
 * @returns {object} DTCG file, ramps, role colors, steps and all adjustments.
 */
export function createColorway({
  name,
  seeds = defaultSeeds,
  overrides = {},
  palette = {},
}) {
  if (!isColorwayName(name)) throw new Error('Choose a valid colorway name.');
  for (const family of Object.keys(seeds)) {
    if (!Object.hasOwn(defaultSeeds, family))
      throw new Error(`Unknown color family: ${family}.`);
  }
  const colors = {};
  const ramps = {};
  const file = { ramps: {} };
  for (const family of Object.keys(defaultSeeds)) {
    colors[family] = toHex(parseColor(seeds[family]));
    ramps[family] = {
      0: '#ffffff',
      ...buildRamp(colors[family], reference),
      1000: '#000000',
    };
    file.ramps[family] = {};
    for (const [step, value] of Object.entries(ramps[family])) {
      file.ramps[family][step] = color(
        value,
        `Sets the ${step} step of the ${family} ramp.`,
      );
    }
  }
  const steps = { light: {}, dark: {} };
  const choices = {};
  for (const mode of Object.keys(overrides)) {
    if (!variations.includes(mode))
      throw new Error(`Unknown variation: ${mode}.`);
    choices[mode] = {};
    for (const [role, value] of Object.entries(overrides[mode])) {
      if (
        !Object.hasOwn(roleRamps, role) ||
        !['string', 'number'].includes(typeof value) ||
        !Object.hasOwn(ramps[roleRamps[role]], value)
      )
        throw new Error(`Choose a valid step for ${mode} ${role}.`);
      choices[mode][role] = String(value);
    }
  }
  file.$extensions = {
    'org.emulsify': { name, seeds: colors, overrides: choices },
  };
  for (const [index, mode] of variations.entries()) {
    for (const [role, defaults] of Object.entries(roleSteps))
      steps[mode][role] = choices[mode]?.[role] ?? defaults[index];
  }
  adjustContrast(ramps, steps);
  const adjustments = [];
  const roles = {};
  for (const [index, mode] of variations.entries()) {
    const group = {};
    const values = {};
    for (const [role, family] of Object.entries(roleRamps)) {
      const from = choices[mode]?.[role] ?? roleSteps[role][index];
      const to = steps[mode][role];
      if (from !== to)
        adjustments.push({ variation: mode, role, family, from, to });
      group[role] = `{ramps.${family}.${to}}`;
      values[role] = ramps[family][to];
    }
    for (const role of ['success', 'info', 'warning', 'error', 'on-error']) {
      let key = role;
      if (role === 'error' && mode === 'dark') key = 'error-dark';
      if (role === 'on-error') key = 'white';
      group[role] = `{palette.${key}}`;
      values[role] = palette['--pal-' + key] ?? defaultPalette[key];
    }
    const channels = [];
    for (const part of parseColor(values.primary))
      channels.push(Number((part * 100).toFixed(3)) + '%');
    values.texture = `rgb(${channels.join(' ')} / ${textureOpacity[mode]})`;
    group.texture = values.texture;
    roles[mode] = values;
    file[mode] = {};
    for (const [role, value] of Object.entries(group))
      file[mode][role] = color(
        value,
        `Sets the ${role.replaceAll('-', ' ')} role color.`,
      );
  }
  return {
    name,
    label: colorwayLabel(name),
    seeds: colors,
    ramps,
    steps,
    roles,
    adjustments,
    file,
  };
}
