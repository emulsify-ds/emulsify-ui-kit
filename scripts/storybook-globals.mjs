/**
 * @file Encodes optional Skin, Brand, and Settings globals for browser checks.
 */

/**
 * Encodes Storybook globals as a single URL query argument.
 *
 * @param {object} values - The requested preview settings.
 * @param {string} [values.skin] - The optional Storybook skin slug.
 * @param {string} [values.brand] - The optional Storybook brand slug.
 * @param {string} [values.settings] - The optional Storybook settings slug.
 * @returns {string} The global overrides, or an empty string for defaults.
 */
export function storybookGlobals({ skin, brand, settings }) {
  if (skin !== undefined && !/^[a-z0-9-]+$/u.test(skin)) {
    throw new Error('--skin requires a lowercase skin slug or none.');
  }
  if (brand !== undefined && !/^[a-z0-9-]+$/u.test(brand)) {
    throw new Error('--brand requires a lowercase brand slug.');
  }
  if (settings !== undefined && !/^[a-z0-9-]+$/u.test(settings)) {
    throw new Error('--settings requires a lowercase settings slug.');
  }
  return [
    skin && `skin:${skin}`,
    brand && brand !== 'emulsify' && `brand:${brand}`,
    settings && settings !== 'none' && `settings:${settings}`,
  ]
    .filter(Boolean)
    .join(';');
}

/**
 * Waits until the requested globals are ready in the Storybook preview.
 *
 * @param {import('puppeteer').Page} page - The story's browser page.
 * @param {object} values - The requested preview settings.
 * @param {string} [values.skin] - The requested Storybook skin slug.
 * @param {string} [values.brand] - The requested Storybook brand slug.
 * @param {string} [values.settings] - The requested Storybook settings slug.
 * @returns {Promise<void>} Resolves after the requested settings are applied.
 */
export async function waitForPreviewGlobals(page, { skin, brand, settings }) {
  if (skin) await page.waitForSelector(`head[data-emulsify-skin="${skin}"]`);
  if (brand === 'none') {
    await page.waitForSelector('head[data-emulsify-theme-none]');
  } else if (brand && brand !== 'emulsify') {
    await page.waitForSelector(`style[data-emulsify-brand="${brand}"]`);
  }
  if (settings && settings !== 'none') {
    await page.waitForSelector(`head[data-emulsify-settings="${settings}"]`);
  }
}
