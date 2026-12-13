/**
 * @file Shares full-page Storybook controls and the preview header's behaviors.
 */

import '../../../components/cta/cta.js';
import '../../../components/navigation/base/base.js';
import '../../../components/navigation/main/main.js';
import '../../../components/offcanvas/offcanvas.js';
import '../../../components/header/header.js';
import { createContainerThemeControls } from '../../../util/storybookContainerControls.js';
import { loadStorybookIcons } from '../../../util/storybookIcons.js';
import { exampleSnapshots } from '../example-snapshots.component.js';

const themeControls = createContainerThemeControls({ componentName: 'Page' });

export const pageArgs = { themeVariation: themeControls.args.themeVariation };
export const pageArgTypes = {
  themeVariation: themeControls.argTypes.themeVariation,
};
export const pageParameters = {
  percy: exampleSnapshots,
  layout: 'fullscreen',
  hasPageMain: true,
  controls: { include: ['themeVariation'] },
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
