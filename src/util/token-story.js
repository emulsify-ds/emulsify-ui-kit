/**
 * @file Builds token preview rows and calculates WCAG contrast for color stories.
 */

/**
 * Pair each token with a copyable CSS custom property reference.
 *
 * @param {Record<string, string|number>} tokens - Token names and resolved values.
 * @param {string} prefix - CSS custom property namespace for the group.
 * @param {string} [sample] - Preview style such as color or spacing.
 * @returns {object[]} Rows ready for the token stories and copy controls.
 */
export function tokenRows(tokens, prefix, sample) {
  return Object.entries(tokens).map(
    /**
     * Format the story row for one token.
     *
     * @param {Array} entry - Token name and resolved value.
     * @param {string} entry."0" - Name used in the copyable custom property reference.
     * @param {string|number} entry."1" - Resolved value shown in the preview.
     * @returns {object} Display values, sample style, and CSS to copy.
     */
    ([name, value]) => ({
      name,
      value,
      usage: `var(--${prefix}-${name})`,
      sample,
    }),
  );
}

// https://www.w3.org/TR/WCAG22/#dfn-relative-luminance
/**
 * Compute the WCAG relative luminance of an sRGB color.
 *
 * @param {string} color - A three-digit or six-digit hexadecimal CSS color.
 * @returns {number} Relative luminance on a scale from black to white.
 */
function luminance(color) {
  const hex = color.slice(1);
  const channels =
    hex.length === 3
      ? [...hex].map(
          /**
           * Expand a shorthand channel to its full hexadecimal value.
           *
           * @param {string} digit - Single hexadecimal channel digit.
           * @returns {string} Two-digit channel representation.
           */
          (digit) => digit.repeat(2),
        )
      : hex.match(/../g);
  // WCAG weights channels in linear light, so decode sRGB before adding them.
  const [red, green, blue] = channels.map(
    /**
     * Convert an encoded channel into a linear intensity.
     *
     * @param {string} channel - Two-digit hexadecimal channel value.
     * @returns {number} Linear intensity between zero and one.
     */
    (channel) => {
      const srgb = Number.parseInt(channel, 16) / 255;
      return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
    },
  );
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/**
 * Compare the relative luminance of two colors using the WCAG contrast formula.
 *
 * @param {string} color - Foreground color in short or full hexadecimal notation.
 * @param {string} background - Background color in short or full hexadecimal notation.
 * @returns {number} Contrast ratio as a number from 1 to 21.
 */
export function contrastRatio(color, background) {
  const colors = [luminance(color), luminance(background)];
  // The formula divides the brighter luminance by the darker one in either color order.
  return (Math.max(...colors) + 0.05) / (Math.min(...colors) + 0.05);
}
