/**
 * @file Encodes optional Skin and Brand settings for local browser checks.
 */

/**
 * Encodes Storybook globals as a single URL query argument.
 *
 * @param {object} values - The requested preview settings.
 * @param {string} [values.skin] - The optional Storybook skin slug.
 * @param {string} [values.brand] - The optional Storybook brand slug.
 * @returns {string} The global overrides, or an empty string for defaults.
 */
export function storybookGlobals({ skin, brand }) {
  if (skin !== undefined && !/^[a-z0-9-]+$/u.test(skin)) {
    throw new Error('--skin requires a lowercase skin slug or none.');
  }
  if (brand !== undefined && !/^[a-z0-9-]+$/u.test(brand)) {
    throw new Error('--brand requires a lowercase brand slug.');
  }
  return [
    skin && `skin:${skin}`,
    brand && brand !== 'emulsify' && `brand:${brand}`,
  ]
    .filter(Boolean)
    .join(';');
}

/**
 * Waits until the requested skin and brand are ready in the Storybook preview.
 *
 * @param {import('puppeteer').Page} page - The story's browser page.
 * @param {object} values - The requested preview settings.
 * @param {string} [values.skin] - The requested Storybook skin slug.
 * @param {string} [values.brand] - The requested Storybook brand slug.
 * @returns {Promise<void>} Resolves after the requested settings are applied.
 */
export async function waitForPreviewGlobals(page, { skin, brand }) {
  if (skin) await page.waitForSelector(`head[data-emulsify-skin="${skin}"]`);
  if (brand === 'none') {
    await page.waitForSelector('head[data-emulsify-theme-none]');
  } else if (brand && brand !== 'emulsify') {
    await page.waitForSelector(`style[data-emulsify-brand="${brand}"]`);
  }
}
