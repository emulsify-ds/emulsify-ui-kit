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
