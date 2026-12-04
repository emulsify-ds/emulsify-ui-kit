/**
 * @file Presents the searchable Icon Browser in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { initMaterialSymbolsBrowser } from '../../util/material-symbols-browser.js';
import materialSymbols from './material-symbols.twig';

export default {
  title: 'Guides/Icon Browser',
  render: renderTwig(materialSymbols),
};

export const IconBrowser = {
  play: ({ canvasElement }) => initMaterialSymbolsBrowser(canvasElement),
  parameters: {
    percy: { waitForSelector: '.js-material-symbols-browser[data-ready]' },
  },
};
