/**
 * @file Previews Containers painted with the brand gradient.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { storybookContainerContext } from '../../util/storybookContainer.js';
import template from './container-gradient.twig';

export default {
  title: 'Examples/Container',
  tags: ['!autodocs'],
  args: { texture: 'none', style: 'none' },
  render: renderTwig(template, { context: storybookContainerContext }),
};

export const Gradient = {};
export const GradientWithTexture = { args: { texture: 'waves' } };
export const GradientContained = { args: { style: 'contained' } };
