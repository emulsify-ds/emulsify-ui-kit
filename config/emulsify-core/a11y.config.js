/**
 * @file Configures the WCAG 2.2 audit for Storybook stories.
 */

import wcag22 from '@emulsify/core/a11y/wcag22';
import defaults from '../../node_modules/@emulsify/core/config/a11y.config.js';

export default {
  ...wcag22,
  // The Storybook index provides the current story IDs.
  components: [],
  ignore: {
    ...defaults.ignore,
    // Pa11y injects axe in the top document. Review embedded content manually.
    codes: [...defaults.ignore.codes, 'frame-tested'],
  },
};
