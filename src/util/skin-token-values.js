/**
 * @file Validates the shared CSS literals accepted for skin token values.
 */

const number = String.raw`[+-]?(?:\d+(?:\.\d+)?|\.\d+)`;
const numericValue = new RegExp(`^${number}$`, 'u');
const dimension = new RegExp(
  `^${number}(?:%|cap|ch|cm|em|ex|ic|in|lh|mm|pc|pt|px|q|rem|rlh|[sld]?v(?:b|h|i|w|min|max))$`,
  'iu',
);
const duration = new RegExp(`^${number}m?s$`, 'iu');
const easing = new RegExp(
  `^cubic-bezier\\(\\s*(${number})\\s*,\\s*${number}\\s*,\\s*(${number})\\s*,\\s*${number}\\s*\\)$`,
  'u',
);
const family = String.raw`(?:'[^'\\\r\n]+'|"[^"\\\r\n]+"|[\p{L}\d_-][\p{L}\d_ -]*)`;
const fontStack = new RegExp(`^${family}(?:\\s*,\\s*${family})*$`, 'u');

const shadowLength = new RegExp(`^(?:0|${number}(?:px|r?em))$`, 'u');
const shadowBlack = String.raw`(?:black|transparent|#000(?:[\da-f]|000(?:[\da-f]{2})?)?|rgb\(0 0 0 / (?:100%|\d{1,2}(?:\.\d+)?%|0?\.\d+|[01])\))`;
const shadowColor = new RegExp(
  `^(?:${shadowBlack}|light-dark\\(${shadowBlack},\\s*${shadowBlack}\\))$`,
  'iu',
);

/**
 * Parse a CSS elevation value for validation and the skin token download.
 * @param {string} value - A neutral outer shadow list, or none.
 * @returns {Array|string|undefined} DTCG layers, none or an invalid value.
 */
export function shadowLayers(value) {
  if (value === 'none') return value;
  const layers = [];
  // Split between layers, keeping the comma inside light-dark().
  for (const layer of value.split(/,\s*(?=[.\d+-])/u)) {
    const parts = layer.trim().split(/\s+/u);
    const lengths = [];
    while (lengths.length < 4 && shadowLength.test(parts[0]))
      lengths.push(parts.shift());
    const color = parts.join(' ');
    const [offsetX, offsetY, blur = '0', spread = '0'] = lengths;
    if (
      lengths.length < 2 ||
      Number.parseFloat(blur) < 0 ||
      !shadowColor.test(color)
    )
      return undefined;
    layers.push({ offsetX, offsetY, blur, spread, color });
  }
  return layers;
}

/**
 * Convert DTCG shadow objects to the same CSS used by Skin Settings.
 * @param {*} value - A CSS literal, DTCG shadow or array of shadows.
 * @returns {string|undefined} CSS shadow list or an invalid value.
 */
export function shadowCss(value) {
  if (typeof value === 'string') return value;
  const layers = [];
  for (const layer of Array.isArray(value) ? value : [value]) {
    if (!layer || (layer.inset !== undefined && layer.inset !== false))
      return undefined;
    const lengths = [];
    for (const key of ['offsetX', 'offsetY', 'blur', 'spread']) {
      const part = layer[key];
      const length = Number.isFinite(part?.value)
        ? `${part.value}${part.unit}`
        : part;
      if (
        typeof length !== 'string' ||
        !shadowLength.test(length) ||
        (key === 'blur' && Number.parseFloat(length) < 0)
      )
        return undefined;
      lengths.push(length);
    }
    let { color } = layer;
    if (color?.colorSpace === 'srgb') {
      const { components, alpha = 1 } = color;
      if (
        !Array.isArray(components) ||
        components.length !== 3 ||
        components[0] !== 0 ||
        components[1] !== 0 ||
        components[2] !== 0 ||
        !Number.isFinite(alpha) ||
        alpha < 0 ||
        alpha > 1
      )
        return undefined;
      color = `rgb(0 0 0 / ${Number((alpha * 100).toFixed(10))}%)`;
    }
    if (typeof color !== 'string' || !shadowColor.test(color)) return undefined;
    layers.push([...lengths, color].join(' '));
  }
  return layers.length ? layers.join(', ') : undefined;
}

/**
 * Checks the CSS literal for one skin token's DTCG type.
 *
 * @param {string} type
 *   The type declared by the skin token contract.
 * @param {string} value
 *   The CSS literal to validate.
 * @returns {boolean}
 *   Whether the literal matches the type.
 */
export function tokenTypeMatches(type, value) {
  if (typeof value !== 'string') return false;
  switch (type) {
    case 'shadow':
      return Boolean(shadowLayers(value));
    case 'fontFamily':
      return fontStack.test(value);
    case 'fontWeight':
      return numericValue.test(value) && +value >= 1 && +value <= 1000;
    case 'number':
      return numericValue.test(value);
    case 'dimension':
      return (
        (numericValue.test(value) && +value === 0) || dimension.test(value)
      );
    case 'duration':
      return duration.test(value) && parseFloat(value) >= 0;
    case 'string': {
      // The settle curve is the contract's one scalar string. DTCG has no
      // linear() type. Accept equally spaced numeric stops or a Bézier curve.
      if (!value.startsWith('linear(') || !value.endsWith(')'))
        return tokenTypeMatches('cubicBezier', value);
      const stops = value.slice(7, -1).split(',');
      for (const stop of stops) {
        if (!numericValue.test(stop.trim()) || !Number.isFinite(+stop))
          return false;
      }
      return stops.length >= 2;
    }
    case 'cubicBezier': {
      const match = easing.exec(value);
      return (
        match !== null &&
        +match[1] >= 0 &&
        +match[1] <= 1 &&
        +match[2] >= 0 &&
        +match[2] <= 1
      );
    }
    default:
      return false;
  }
}
