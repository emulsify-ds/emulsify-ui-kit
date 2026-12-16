/**
 * @file Shares full-page Storybook parameters and the preview header's behaviors.
 */

import '../../../components/cta/cta.js';
import '../../../components/navigation/base/base.js';
import '../../../components/navigation/main/main.js';
import '../../../components/offcanvas/offcanvas.js';
import '../../../components/header/header.js';
import { loadStorybookIcons } from '../../../util/storybookIcons.js';
import { installedColorways } from '../../../util/storybook-colorways.js';
import custom from '../../../../tests/fixtures/palettes/custom.css?raw';

// Storybook disables just these two toolbar items for the duration of the page.
export const pageGlobals = {
  colorway: installedColorways.selected.value,
  colorwayVariation: 'light',
};

export const pageParameters = {
  percy: {
    additionalSnapshots: [
      { suffix: ' (Custom palette)', percyCSS: custom },
      { suffix: ' (Classic)', globals: { skin: 'classic' } },
    ],
  },
  layout: 'fullscreen',
  hasPageMain: true,
  controls: { disable: true },
};

/**
 * Preload icons rendered by the shared header and by the individual page.
 *
 * @param {string[]} names - Additional SVG icon names for the page.
 * @returns {Promise<object>} Storybook loader context.
 */
export function loadPageIcons(names = []) {
  return loadStorybookIcons([...new Set(['menu', 'xmark', ...names])]);
}
