/**
 * @file Sets up the Storybook preview, Drupal behavior shim support, and preview landmark.
 */

import { createElement } from 'react';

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

// export global parameters as config overrides.
// This is useful for reorganizing your stories.
// See https://storybook.js.org/docs/writing-stories/parameters#story-parameters.
export const overrideParams = {
  actions: { argTypesRegex: '^on[A-Z].*' },
  layout: 'fullscreen',
  options: {
    storySort: {
      method: 'alphabetical',
      order: ['Welcome', 'Guides', 'Base', 'Layout', 'Components', 'Examples'],
      locales: 'en-US',
    },
  },
};
