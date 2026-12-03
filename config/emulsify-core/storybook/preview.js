/**
 * @file Sets up the Storybook preview, Drupal behavior shim support, and preview landmark.
 */

import { createElement } from 'react';
import { create } from 'storybook/theming';
import { docsPalette } from './theme-colors.js';

// The package export omits the leading `./` required by Vite.
import once from '../../../node_modules/@drupal/once/src/once.js';
import '../../../src/util/copy-usage.js';

window.once = once;

export const decorators = [
  (Story, { parameters, viewMode }) =>
    viewMode === 'story' && !parameters.hasPageMain
      ? createElement('main', null, Story())
      : Story(),
];

export const parameters = {
  actions: { argTypesRegex: '^on[A-Z].*' },
  layout: 'fullscreen',
  docs: { theme: create(docsPalette) },
  options: {
    storySort: {
      method: 'alphabetical',
      order: ['Welcome', 'Guides', 'Base', 'Layout', 'Components', 'Examples'],
      locales: 'en-US',
    },
  },
};
