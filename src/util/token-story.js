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

export { contrastRatio } from './color.js';
