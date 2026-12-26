/**
 * @file Applies Emulsify branding to Storybook's manager.
 */

import { createEmulsifyTheme } from '@emulsify/core/storybook';

export default createEmulsifyTheme({
  brandTitle: 'Emulsify UI Kit',
  brandImage: './assets/images/logo-text-white.svg',
  brandUrl: './',
  brandTarget: '_self',
});
