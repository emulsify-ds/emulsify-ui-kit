/**
 * @file Presents the searchable Material Symbols catalogue in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { initMaterialSymbolsBrowser } from '../../util/material-symbols-browser.js';
import materialSymbols from './material-symbols.twig';

export default {
  title: 'Base/Icons',
  render: renderTwig(materialSymbols),
};

export const MaterialIconsLibrary = {
  play: ({ canvasElement }) => initMaterialSymbolsBrowser(canvasElement),
  parameters: {
    percy: { waitForSelector: '.js-material-symbols-browser[data-ready]' },
  },
};
