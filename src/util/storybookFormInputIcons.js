/**
 * @file Preloads the inline icons used by Form Input previews.
 */

/**
 * Waits for the field and validation SVGs to enter Core's Twig source cache.
 *
 * @returns {Promise<object>} Empty Storybook loader context.
 */
export async function loadFormInputIcons() {
  const { getAssetText, whenAssetTextLoaded } =
    await import('virtual:emulsify-twig-asset-sources');
  const paths = [
    '@assets/icons/calendar.svg',
    '@assets/icons/call.svg',
    '@assets/icons/chevron-left.svg',
    '@assets/icons/chevron-right.svg',
    '@assets/icons/circle-exclamation.svg',
    '@assets/icons/clock.svg',
    '@assets/icons/link.svg',
    '@assets/icons/lock.svg',
    '@assets/icons/mail.svg',
    '@assets/icons/search.svg',
    '@assets/icons/tag.svg',
    '@assets/icons/triangle-exclamation.svg',
  ];

  // Fast loads in WebKit can finish before Core subscribes to source updates.
  for (const path of paths) getAssetText(path);
  await Promise.all(paths.map(whenAssetTextLoaded));
  return {};
}
