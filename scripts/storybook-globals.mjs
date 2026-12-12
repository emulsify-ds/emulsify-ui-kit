/**
 * @file Encodes optional Skin and Brand settings for local browser checks.
 */

/**
 * Encodes Storybook globals as a single URL query argument.
 *
 * @param {object} values - The requested preview settings.
 * @param {string} [values.skin] - The optional Structure only value.
 * @param {string} [values.brand] - The optional Storybook brand slug.
 * @returns {string} The global overrides, or an empty string for defaults.
 */
export function storybookGlobals({ skin, brand }) {
  if (skin !== undefined && skin !== 'none') {
    throw new Error('--skin accepts only none.');
  }
  if (brand !== undefined && !/^[a-z0-9-]+$/u.test(brand)) {
    throw new Error('--brand requires a lowercase brand slug.');
  }
  return [
    skin && 'skin:none',
    brand && brand !== 'emulsify' && `brand:${brand}`,
  ]
    .filter(Boolean)
    .join(';');
}

/**
 * Confirms that Storybook applied the requested theme rather than its default.
 *
 * @param {import('puppeteer').Page} page - The story's browser page.
 * @param {string} [brand] - The requested Storybook brand slug.
 * @returns {Promise<void>} Resolves when the brand has been applied.
 */
export async function waitForPreviewBrand(page, brand) {
  if (brand === 'none') {
    await page.waitForSelector('head[data-emulsify-theme-none]');
  } else if (brand && brand !== 'emulsify') {
    await page.waitForSelector(`style[data-emulsify-brand="${brand}"]`);
  }
}
