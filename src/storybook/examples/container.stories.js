/**
 * @file Previews Containers painted with the brand gradient.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import { createContainerThemeControls } from '../../util/storybookContainerControls.js';
import template from './container-gradient.twig';

const theme = createContainerThemeControls({ componentName: 'Container' });

export default {
  title: 'Examples/Container',
  tags: ['!autodocs'],
  args: { ...theme.args, texture: 'none', style: 'none' },
  argTypes: theme.argTypes,
  render: renderTwig(
    withStorybookContainer(template, {
      componentWidth: 'full',
      spacing: 'none',
    }),
  ),
};

export const Gradient = {};
export const GradientWithTexture = { args: { texture: 'waves' } };
export const GradientContained = { args: { style: 'contained' } };
