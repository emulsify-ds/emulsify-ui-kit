/**
 * @file Preloads inline SVGs before Storybook renders their Twig templates.
 */

/**
 * Waits for the requested icons to enter Core's Twig source cache.
 *
 * @param {string[]} names - Icon filenames without their extension.
 * @returns {Promise<object>} Empty Storybook loader context.
 */
export async function loadStorybookIcons(names) {
  const { getAssetText, whenAssetTextLoaded } =
    await import('virtual:emulsify-twig-asset-sources');
  // WebKit can finish loading before Core subscribes to asset source updates.
  const paths = [];
  for (const name of names) paths.push(`@assets/icons/${name}.svg`);
  for (const path of paths) getAssetText(path);
  await Promise.all(paths.map(whenAssetTextLoaded));
  return {};
}
