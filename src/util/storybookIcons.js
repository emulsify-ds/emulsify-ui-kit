/**
 * @file Lists installed SVGs and preloads inline artwork for Twig stories.
 */

const assets = import.meta.glob('/assets/icons/*.svg');
export const iconNames = Object.keys(assets)
  .map(
    /**
     * Derive the shared gallery and picker keys from the installed files.
     * @param {string} path - Installed SVG path.
     * @returns {string} Icon name without its extension.
     */
    (path) => path.split('/').at(-1).slice(0, -4),
  )
  .filter(
    /**
     * Only offer names the Icon schema and both renderers accept.
     * @param {string} name - Filename without its extension.
     * @returns {boolean} Whether the name is valid.
     */
    (name) => /^[a-z0-9][a-z0-9_-]*$/u.test(name),
  )
  .sort();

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
