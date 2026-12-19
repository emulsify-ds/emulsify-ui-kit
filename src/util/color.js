/**
 * @file Converts opaque CSS colors, generates sRGB ramps, and checks WCAG contrast.
 */

const colorNumber =
  /^([+-]?(?:\d*\.\d+|\d+)(?:e[+-]?\d+)?)(%|deg|grad|rad|turn)?$/u;
const gamutTolerance = 0.000001;

/**
 * Limit an intensity to the unit interval.
 *
 * @param {number} value - Intensity.
 * @returns {number} A value from zero to one.
 */
function clamp(value) {
  return Math.min(1, Math.max(0, value));
}

/**
 * Decode an sRGB channel into linear light.
 *
 * @param {number} value - Encoded sRGB intensity.
 * @returns {number} Linear intensity.
 */
function toLinear(value) {
  const magnitude = Math.abs(value);
  const linear =
    magnitude <= 0.04045
      ? magnitude / 12.92
      : ((magnitude + 0.055) / 1.055) ** 2.4;
  return Math.sign(value) * linear;
}

/**
 * Encode a linear intensity as sRGB.
 *
 * @param {number} value - Linear intensity.
 * @returns {number} Encoded sRGB intensity.
 */
function fromLinear(value) {
  const magnitude = Math.abs(value);
  const srgb =
    magnitude <= 0.0031308
      ? 12.92 * magnitude
      : 1.055 * magnitude ** (1 / 2.4) - 0.055;
  return Math.sign(value) * srgb;
}

// Björn Ottosson's published sRGB/OKLab matrices, updated January 2021.
// https://bottosson.github.io/posts/oklab/#converting-from-linear-srgb-to-oklab

/**
 * Convert encoded sRGB into OKLab.
 *
 * @param {number[]} rgb - Red, green, and blue channels.
 * @returns {number[]} OKLab lightness and opponent axes.
 */
export function srgbToOklab(rgb) {
  const [r, g, b] = rgb.map(toLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/**
 * Convert OKLab to encoded sRGB, before gamut mapping.
 *
 * @param {number[]} lab - OKLab lightness and opponent axes.
 * @returns {number[]} Encoded sRGB channels, possibly outside zero to one.
 */
export function oklabToSrgb([lightness, a, b]) {
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map(fromLinear);
}

/**
 * Convert rectangular OKLab coordinates into cylindrical OKLCH coordinates.
 *
 * @param {number[]} lab - OKLab lightness and opponent axes.
 * @returns {number[]} Lightness, chroma, and hue in degrees.
 */
export function oklabToOklch([lightness, a, b]) {
  const chroma = Math.hypot(a, b);
  if (chroma < 0.0000001) return [lightness, 0, 0];
  return [lightness, chroma, ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360];
}

/**
 * Convert cylindrical OKLCH coordinates into rectangular OKLab coordinates.
 *
 * @param {number[]} lch - Lightness, chroma, and hue in degrees.
 * @returns {number[]} OKLab lightness and opponent axes.
 */
export function oklchToOklab([lightness, chroma, hue]) {
  const radians = (hue * Math.PI) / 180;
  return [lightness, chroma * Math.cos(radians), chroma * Math.sin(radians)];
}

/**
 * Test whether an encoded intensity is inside the gamut, with roundoff tolerance.
 *
 * @param {number} channel - Encoded intensity.
 * @returns {boolean} Whether the channel can be represented in sRGB.
 */
function inGamut(channel) {
  return channel >= -gamutTolerance && channel <= 1 + gamutTolerance;
}

/**
 * Reduce OKLCH chroma at fixed lightness and hue to fit the sRGB gamut.
 * https://www.w3.org/TR/css-color-4/#gamut-mapping
 *
 * @param {number[]} lch - Lightness, chroma, and hue in degrees.
 * @returns {number[]} Gamut-mapped encoded sRGB channels.
 */
export function gamutMap([lightness, chroma, hue]) {
  if (lightness <= 0) return [0, 0, 0];
  if (lightness >= 1) return [1, 1, 1];

  // The entire sRGB gamut lies below 1 in OKLCH chroma.
  let upper = clamp(chroma);
  let lower = 0;
  const original = oklabToSrgb(oklchToOklab([lightness, upper, hue]));
  if (original.every(inGamut)) return original.map(clamp);

  // Search the same OKLCH ray from the neutral point to its gamut boundary.
  while (upper - lower > 0.0000001) {
    const middle = (upper + lower) / 2;
    const rgb = oklabToSrgb(oklchToOklab([lightness, middle, hue]));
    if (rgb.every(inGamut)) lower = middle;
    else upper = middle;
  }
  return oklabToSrgb(oklchToOklab([lightness, lower, hue])).map(clamp);
}

/**
 * Resolve a CSS number or percentage into a channel value.
 *
 * @param {string} value - CSS token.
 * @param {number} percentScale - Channel value represented by 100%.
 * @param {boolean} [percentOnly=false] - Require a percentage.
 * @returns {number} Channel value, or NaN for an invalid token.
 */
function component(value, percentScale, percentOnly = false) {
  if (value === 'none') return 0;
  const [, digits, unit] = colorNumber.exec(value) ?? [];
  const number = Number(digits);
  if (!Number.isFinite(number)) return NaN;
  if (unit === '%') return (number / 100) * percentScale;
  return unit || percentOnly ? NaN : number;
}

/**
 * Convert a CSS hue angle to degrees.
 *
 * @param {string} value - CSS angle or unitless degrees.
 * @returns {number} Hue in degrees, or NaN for an invalid angle.
 */
function hueDegrees(value) {
  if (value === 'none') return 0;
  const [, digits, unit = 'deg'] = colorNumber.exec(value) ?? [];
  const scale = { deg: 1, grad: 0.9, rad: 180 / Math.PI, turn: 360 }[unit];
  // Take the remainder before adding a turn to avoid overflow for large angles.
  const angle = (Number(digits) % (360 / scale)) * scale;
  return (angle + 360) % 360;
}

/**
 * Read three function arguments plus optional alpha from CSS color syntax.
 *
 * @param {string} body - Function arguments.
 * @param {boolean} commaSyntax - Whether the function also accepts legacy commas.
 * @returns {string[]|null} Three channels and alpha, or null for invalid syntax.
 */
function argumentsForColor(body, commaSyntax) {
  if (body.includes(',')) {
    if (!commaSyntax || body.includes('/')) return null;
    const parts = body.split(/\s*,\s*/u);
    if (parts.includes('none')) return null;
    if (parts.length === 3) return [...parts, '1'];
    return parts.length === 4 ? parts : null;
  }

  const [components, alpha = '1', ...extra] = body.split(/\s*\/\s*/u);
  const parts = components.split(/\s+/u);
  return parts.length === 3 && !extra.length ? [...parts, alpha] : null;
}

/**
 * Convert HSL coordinates to encoded sRGB.
 *
 * @param {number} hue - Angle in degrees.
 * @param {number} saturation - Saturation in the unit interval.
 * @param {number} lightness - Lightness in the unit interval.
 * @returns {number[]} Encoded sRGB intensities.
 */
function hslToSrgb(hue, saturation, lightness) {
  const a = saturation * Math.min(lightness, 1 - lightness);
  /**
   * Calculate one channel of the hue wheel.
   *
   * @param {number} offset - Channel offset on the hue wheel.
   * @returns {number} Channel intensity.
   */
  function channel(offset) {
    const position = (offset + hue / 30) % 12;
    return (
      lightness - a * Math.max(-1, Math.min(position - 3, 9 - position, 1))
    );
  }
  return [channel(0), channel(8), channel(4)];
}

/**
 * Parse an opaque CSS color into the sRGB gamut.
 * Seed colors and contrast probes need opaque colors to stand on their own.
 *
 * @param {string} css - Hex, rgb(), hsl(), oklch(), oklab(), or color(srgb ...) color.
 * @returns {number[]} Encoded sRGB intensities in the unit interval.
 * @throws {TypeError} If the color is invalid or nonopaque.
 */
export function parseColor(css) {
  const value = typeof css === 'string' ? css.trim().toLowerCase() : '';
  const invalid = new TypeError(
    `Expected an opaque CSS color. Received ${css}.`,
  );
  if (/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/u.test(value)) {
    const short = value.length <= 5;
    const rgb = [];
    for (let index = 1; index < value.length; index += short ? 1 : 2) {
      const digits = short
        ? value[index].repeat(2)
        : value.slice(index, index + 2);
      rgb.push(Number.parseInt(digits, 16) / 255);
    }
    const [r, g, b, alpha = 1] = rgb;
    if (alpha !== 1) throw invalid;
    return [r, g, b];
  }

  const match = /^(rgba?|hsla?|oklab|oklch|color)\(([\s\S]+)\)$/u.exec(value);
  if (!match) throw invalid;
  const [, format, parameters] = match;
  const legacy = ['rgb', 'rgba', 'hsl', 'hsla'].includes(format);
  const body = parameters.trim();
  if (format === 'color' && !/^srgb\s+/u.test(body)) throw invalid;
  const args = argumentsForColor(
    format === 'color' ? body.replace(/^srgb\s+/u, '') : body,
    legacy,
  );
  if (!args) throw invalid;
  const [first, second, third, alpha] = args;
  if (clamp(component(alpha, 1)) !== 1) throw invalid;

  let channels;
  if (format === 'hsl' || format === 'hsla') {
    channels = hslToSrgb(
      hueDegrees(first),
      clamp(component(second, 1, true)),
      clamp(component(third, 1, true)),
    );
  } else if (format === 'oklch' || format === 'oklab') {
    const lightness = clamp(component(first, 1));
    const a = component(second, 0.4);
    const b = format === 'oklab' ? component(third, 0.4) : hueDegrees(third);
    if (![lightness, a, b].every(Number.isFinite)) throw invalid;
    const lch =
      format === 'oklab' ? oklabToOklch([lightness, a, b]) : [lightness, a, b];
    return gamutMap(lch);
  } else {
    const divisor = format === 'color' ? 1 : 255;
    if (
      body.includes(',') &&
      (first.endsWith('%') !== second.endsWith('%') ||
        first.endsWith('%') !== third.endsWith('%'))
    )
      throw invalid;
    channels = [
      component(first, divisor) / divisor,
      component(second, divisor) / divisor,
      component(third, divisor) / divisor,
    ];
  }
  if (!channels.every(Number.isFinite)) throw invalid;
  if (format === 'color' && !channels.every(inGamut)) {
    const lab = srgbToOklab(channels);
    if (!lab.every(Number.isFinite)) throw invalid;
    return gamutMap(oklabToOklch(lab));
  }
  return channels.map(clamp);
}

/**
 * Serialize in-gamut, encoded sRGB channels as hexadecimal CSS.
 *
 * @param {number[]} rgb - Encoded sRGB intensities.
 * @returns {string} Six-digit sRGB hex.
 */
export function toHex([r, g, b]) {
  let hex = '#';
  for (const channel of [r, g, b]) {
    hex += Math.round(clamp(channel) * 255)
      .toString(16)
      .padStart(2, '0');
  }
  return hex;
}

/**
 * Build a ramp with the reference's lightnesses and relative chroma curve.
 *
 * @param {string} seed - Opaque CSS color defining the new hue and chroma.
 * @param {Record<string, string>} reference - Reference ramp colors keyed by step.
 * @param {object} [options] - Ramp generation settings.
 * @param {boolean} [options.lockSeed=true] - Preserve the seed at its nearest step.
 * @returns {Record<string, string>} Ramp steps as six-digit sRGB hex.
 */
export function buildRamp(seed, reference, { lockSeed = true } = {}) {
  const rgb = parseColor(seed);
  const [seedLightness, seedChroma, seedHue] = oklabToOklch(srgbToOklab(rgb));
  const steps = [];
  let anchor;
  for (const [key, hex] of Object.entries(reference)) {
    const [lightness, chroma] = oklabToOklch(srgbToOklab(parseColor(hex)));
    const distance = Math.abs(lightness - seedLightness);
    const step = { key, lightness, chroma, distance };
    steps.push(step);
    if (!anchor || distance < anchor.distance) anchor = step;
  }
  if (!anchor) return {};

  const ramp = {};
  for (const step of steps) {
    // An achromatic reference step has no chroma for normalizing the curve.
    const intensity = anchor.chroma ? step.chroma / anchor.chroma : 1;
    ramp[step.key] = toHex(
      lockSeed && step === anchor
        ? rgb
        : gamutMap([step.lightness, seedChroma * intensity, seedHue]),
    );
  }
  return ramp;
}

/**
 * Calculate relative luminance in linear light.
 * https://www.w3.org/TR/WCAG22/#dfn-relative-luminance
 *
 * @param {string|number[]} color - CSS color or encoded sRGB channels.
 * @returns {number} Relative luminance from black to white.
 */
function luminance(color) {
  const [r, g, b] = (typeof color === 'string' ? parseColor(color) : color).map(
    toLinear,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Compare the luminance of two opaque colors using the WCAG 2 contrast formula.
 *
 * @param {string|number[]} foreground - CSS color or encoded sRGB channels.
 * @param {string|number[]} background - CSS color or encoded sRGB channels.
 * @returns {number} Contrast ratio between one and twenty-one.
 */
export function contrastRatio(foreground, background) {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
