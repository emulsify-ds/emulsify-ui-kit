/**
 * @file Previews Container content, named themes, and textures in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import docs from './container.docs.js';
import schema from './container.yml';
import containerTwig from './container.twig';

const { argTypes: widthControls, args: widthDefaults } =
  createContainerWidthControls({ componentName: 'Container' });
const { argTypes: themeControls, args: themeDefaults } =
  createContainerThemeControls({ componentName: 'Container' });
const fixture = argsFromSchema(schema.props);
const appearance = { category: 'Appearance' };
const content = { category: 'Content' };
const spacingLabels = {
  none: '0x Spacing',
  one: '1x Spacing',
  two: '2x Spacing',
  three: '3x Spacing',
  four: '4x Spacing',
};
const textureLabels = {
  waves: 'Waves',
  blueprint: 'Blueprint',
  'dot-grid': 'Dot Grid',
  contour: 'Contour',
};

export default {
  title: 'Layout/Container',
  tags: ['autodocs'],
  parameters: { docs },
  render: renderTwig(
    ({ width, theme, themeVariation, container__show_texture, ...args }) =>
      containerTwig({
        ...fixture,
        ...args,
        container__width: width,
        container__theme: theme,
        container__theme__variation: themeVariation,
        container__show_background: Boolean(theme),
        container__texture: container__show_texture
          ? args.container__texture
          : 'none',
      }),
  ),
  argTypes: {
    ...themeControls,
    container__style: {
      name: 'Container Style',
      control: {
        type: 'select',
        labels: { none: 'None', contained: 'Contained' },
      },
      options: ['none', 'contained'],
      table: appearance,
    },
    container__layout: {
      name: 'Container Layout',
      control: {
        type: 'select',
        labels: { stacked: 'Stacked', inline: 'Inline' },
      },
      options: ['stacked', 'inline'],
      table: appearance,
    },
    ...widthControls,
    container__spacing: {
      name: 'Container Spacing',
      control: { type: 'select', labels: spacingLabels },
      options: Object.keys(spacingLabels),
      table: appearance,
    },
    container__alignment: {
      name: 'Component Alignment',
      control: 'select',
      options:
        schema.props.properties.container__alignment.enum.filter(Boolean),
      table: appearance,
    },
    container__align_intro: {
      name: 'Container Intro Alignment',
      control: 'select',
      options:
        schema.props.properties.container__align_intro.enum.filter(Boolean),
      table: appearance,
    },
    container__gradient: {
      name: 'Brand Gradient',
      control: 'boolean',
      table: appearance,
    },
    container__show_texture: {
      name: 'Show Background Texture',
      control: 'boolean',
      table: appearance,
    },
    container__texture: {
      name: 'Background Texture',
      control: { type: 'select', labels: textureLabels },
      options: Object.keys(textureLabels),
      if: { arg: 'container__show_texture', truthy: true },
      table: appearance,
    },
    container__overline: {
      name: 'Container Overline',
      control: 'text',
      table: content,
    },
    container__heading: {
      name: 'Container Heading',
      control: 'text',
      table: content,
    },
    container__subheading: {
      name: 'Container Subheading',
      control: 'text',
      table: content,
    },
    container__text: {
      name: 'Container Text',
      control: 'text',
      table: content,
    },
  },
  args: {
    ...themeDefaults,
    container__style: fixture.container__style,
    container__layout: fixture.container__layout,
    ...widthDefaults,
    container__spacing: fixture.container__spacing,
    container__alignment: fixture.container__alignment,
    container__align_intro: fixture.container__align_intro,
    container__gradient: fixture.container__gradient,
    container__show_texture: false,
    container__texture: 'waves',
    container__overline: fixture.container__overline,
    container__heading: fixture.container__heading,
    container__subheading: fixture.container__subheading,
    container__text: fixture.container__text,
  },
};

export const Container = {};
