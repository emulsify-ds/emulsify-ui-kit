/**
 * @file Shares full-page Storybook parameters and the preview header's behaviors.
 */

import '../../../components/cta/cta.js';
import '../../../components/navigation/base/base.js';
import '../../../components/navigation/main/main.js';
import '../../../components/offcanvas/offcanvas.js';
import '../../../components/header/header.js';
import { loadStorybookIcons } from '../../../util/storybookIcons.js';
import { exampleSnapshots } from '../example-snapshots.component.js';

export const pageParameters = {
  percy: exampleSnapshots,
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
