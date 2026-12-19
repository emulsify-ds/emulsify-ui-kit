/**
 * @file Applies Emulsify branding to Storybook's manager.
 */

import { create } from 'storybook/theming';
import { managerPalette } from './theme-colors.js';

export default create({
  ...managerPalette,
  brandTitle: 'Emulsify UI Kit',
  brandImage: './assets/images/logo-text-white.svg',
  brandUrl: './',
  brandTarget: '_self',
});
