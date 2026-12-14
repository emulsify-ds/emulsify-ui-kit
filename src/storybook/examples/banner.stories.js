/**
 * @file Previews Banner styles over a brand gradient.
 */

import { renderTwig } from '@emulsify/core/storybook';

import { storybookContainerContext } from '../../util/storybookContainer.js';
import schema from '../../components/banner/banner.component.yml';
import template from '../../components/banner/banner.twig';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { createContainerWidthControls } from '../../util/storybookContainerControls.js';

const fixture = argsFromSchema(schema.props);
const width = createContainerWidthControls({
  componentName: 'Banner',
  defaultWidth: fixture.banner__width,
});

export default {
  title: 'Examples/Banner',
  tags: ['!autodocs'],
  args: width.args,
  argTypes: width.argTypes,
};

/**
 * Builds a fixed gradient example with the Banner schema fixture.
 *
 * @param {string} style - Banner style.
 * @param {string} texture - Background texture.
 * @returns {object} The example story.
 */
function gradientExample(style, texture = 'none') {
  return {
    render: renderTwig(
      ({ width, colorway, colorwayVariation }) =>
        template({
          ...fixture,
          banner__style: style,
          banner__gradient: true,
          banner__texture: texture,
          banner__width: width,
          banner__colorway: colorway,
          banner__colorway__variation: colorwayVariation,
        }),
      { context: storybookContainerContext },
    ),
  };
}

export const ColorBlockGradient = gradientExample('color-block');
export const ColorBlockGradientWithTexture = gradientExample(
  'color-block',
  'waves',
);
export const OverlayGradient = gradientExample('overlay');
export const OverlayGradientWithTexture = gradientExample('overlay', 'waves');
