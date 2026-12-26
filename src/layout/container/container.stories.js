/**
 * @file Previews Container content, named colorways, and textures in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { storybookContainerContext } from '../../util/storybookContainer.js';
import {
  createContainerWidthControls,
  gradientControl,
} from '../../util/storybookContainerControls.js';
import { containerGradients } from '../../util/storybook-section-states.js';
import docs from './container.docs.js';
import schema from './container.yml';
import containerTwig from './container.twig';
import gridTwig from '../grid/grid.twig';

const { argTypes: widthControls, args: widthDefaults } =
  createContainerWidthControls({ componentName: 'Container' });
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
const activeGradients = gradientControl.options.filter(
  (value) => value !== 'none',
);
const textureLabels = {
  waves: 'Waves',
  blueprint: 'Blueprint',
  'dot-grid': 'Dot Grid',
  contour: 'Contour',
};

// Layout is installed even when the project does not select CTA.
const actionTemplates = import.meta.env
  ? import.meta.glob('../../components/cta/cta.twig', { eager: true })
  : {};
const ctaTwig = actionTemplates['../../components/cta/cta.twig']?.default;

// Exercise inline links and each CTA on the dark gradient in the same story.
function gradientContent() {
  const actions = {
    primary: 'Get tickets',
    secondary: 'Browse events',
    link: 'See opening hours',
    clean: 'Visitor information',
  };
  return [
    '<p>Explore the night sky with guides from the planetarium. <a href="#section-sky">Read the visitor guide</a> before you arrive.</p>',
    ...Object.entries(actions).map(([variant, label]) =>
      ctaTwig({
        cta__text: label,
        cta__url: '#section-sky',
        cta__modifiers: [variant],
      }),
    ),
  ].join(' ');
}

const textureControls = {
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
};
const textureDefaults = {
  container__show_texture: false,
  container__texture: 'waves',
};

export default {
  title: 'Layout/Container',
  tags: ['autodocs'],
  parameters: { docs },
};

export const Container = {
  parameters: { percy: { additionalSnapshots: containerGradients } },
  loaders: [
    async ({ args }) => {
      // Only the moving background needs the viewport behavior in this preview.
      if (
        args.container__ambient &&
        activeGradients.includes(args.container__gradient)
      )
        await import('./container.js');
    },
  ],
  render: renderTwig(
    ({
      width,
      colorway,
      colorwayVariation,
      container__show_texture,
      ...args
    }) =>
      containerTwig({
        ...fixture,
        ...args,
        ...(activeGradients.includes(args.container__gradient) &&
          ctaTwig && {
            container__id: 'sky',
            container__content: gradientContent(),
          }),
        container__width: width,
        container__colorway: colorway,
        container__colorway__variation: colorwayVariation,
        container__show_background: true,
        container__texture: container__show_texture
          ? args.container__texture
          : 'none',
      }),
    { context: storybookContainerContext },
  ),
  argTypes: {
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
    container__gradient: gradientControl,
    ...textureControls,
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
    container__ambient: {
      name: 'Container Ambient',
      control: 'boolean',
      if: { arg: 'container__gradient', neq: 'none' },
      table: { category: 'Behavior' },
    },
  },
  args: {
    container__style: fixture.container__style,
    container__layout: fixture.container__layout,
    ...widthDefaults,
    container__spacing: fixture.container__spacing,
    container__alignment: fixture.container__alignment,
    container__align_intro: fixture.container__align_intro,
    container__gradient: fixture.container__gradient,
    ...textureDefaults,
    container__overline: fixture.container__overline,
    container__heading: fixture.container__heading,
    container__subheading: fixture.container__subheading,
    container__text: fixture.container__text,
    container__ambient: fixture.container__ambient,
  },
};

export const Gradients = {
  argTypes: textureControls,
  args: textureDefaults,
  render: renderTwig(
    ({
      colorway,
      colorwayVariation,
      container__show_texture,
      container__texture,
    }) =>
      gridTwig({
        grid__columns: 4,
        grid__spacing: 'quarter',
        grid__content: gradientControl.options
          .map((option) =>
            containerTwig({
              container__colorway: colorway,
              container__colorway__variation: colorwayVariation,
              container__show_background: true,
              container__gradient: option,
              container__texture: container__show_texture
                ? container__texture
                : 'none',
              container__spacing: 'two',
              container__heading: gradientControl.control.labels[option],
              container__content:
                'Explore the night sky with guides from the planetarium.',
            }),
          )
          .join(''),
      }),
    { context: storybookContainerContext },
  ),
};
