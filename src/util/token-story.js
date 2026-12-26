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

/**
 * Add the installed skin values when a token has more than one value.
 *
 * @param {object[]} rows - Preview rows from tokenRows.
 * @param {object} tokens - Generated token data and skin metadata.
 * @returns {object[]} Rows for the token stories.
 */
export function withSkinValues(rows, tokens) {
  const valuesByUsage = new Map();
  for (const { name, tier, value } of tokens.reference) {
    if (tier === 'skin') valuesByUsage.set(`var(${name})`, value);
  }

  const result = [];
  for (const row of rows) {
    const values = valuesByUsage.get(row.usage) ?? {};
    if (new Set(Object.values(values)).size < 2) {
      result.push(row);
      continue;
    }
    const skinValues = [];
    for (const [name, value] of Object.entries(values)) {
      skinValues.push({ label: tokens.skins[name]?.label ?? name, value });
    }
    result.push({ ...row, skinValues });
  }
  return result;
}

export { contrastRatio } from './color.js';
