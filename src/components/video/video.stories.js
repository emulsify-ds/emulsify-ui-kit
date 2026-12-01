/**
 * @file Presents the Video story and its player controls in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';

import { argsFromSchema } from '../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import { createContainerWidthControls } from '../../util/storybookContainerControls.js';
import schema from './video.component.yml';
import docs from './video.docs.js';
import './video.js';
import videoTwig from './video.twig';

const widthControls = createContainerWidthControls({ componentName: 'Video' });
const {
  video__aspect_ratio,
  video__type,
  video__sources,
  video__tracks,
  video__poster,
  video__show_placeholder,
  video__show_caption,
  video__caption,
  video__show_credit,
  video__credit,
  ...videoFixture
} = argsFromSchema(schema.props);

export default {
  title: 'Components/Video',
  tags: ['autodocs'],
  parameters: { docs },
  render: renderTwig(
    withStorybookContainer((args) =>
      videoTwig({
        ...videoFixture,
        ...args,
        video__title:
          args.video__type === 'embed'
            ? 'Component-Based Theming in Drupal'
            : 'Bee on a flower',
      }),
    ),
  ),
  args: {
    video__aspect_ratio,
    ...widthControls.args,
    theme: 'default',
    themeVariation: 'light',
    video__type,
    video__sources,
    video__tracks,
    video__poster,
    video__show_placeholder,
    video__show_caption,
    video__caption,
    video__show_credit,
    video__credit,
  },
  argTypes: {
    video__aspect_ratio: {
      name: 'Aspect ratio',
      control: 'select',
      options: schema.props.properties.video__aspect_ratio.enum.filter(Boolean),
      table: { category: 'Appearance' },
    },
    ...widthControls.argTypes,
    video__type: {
      name: 'Video type',
      control: 'select',
      options: schema.props.properties.video__type.enum.filter(Boolean),
      table: { category: 'Content' },
    },
    video__sources: {
      name: 'HTML5 sources',
      control: 'object',
      if: { arg: 'video__type', eq: 'html5' },
      table: { category: 'Content' },
    },
    video__tracks: {
      name: 'Text tracks',
      control: 'object',
      if: { arg: 'video__type', eq: 'html5' },
      table: { category: 'Content' },
    },
    video__poster: {
      name: 'Native poster URL',
      control: 'text',
      if: { arg: 'video__type', eq: 'html5' },
      table: { category: 'Content' },
    },
    video__show_placeholder: {
      name: 'Show placeholder',
      control: 'boolean',
      table: { category: 'Content' },
    },
    video__show_caption: {
      name: 'Show caption',
      control: 'boolean',
      table: { category: 'Content' },
    },
    video__caption: {
      name: 'Caption',
      control: 'text',
      if: { arg: 'video__show_caption', truthy: true },
      table: { category: 'Content' },
    },
    video__show_credit: {
      name: 'Show credit',
      control: 'boolean',
      table: { category: 'Content' },
    },
    video__credit: {
      name: 'Credit',
      control: 'text',
      if: { arg: 'video__show_credit', truthy: true },
      table: { category: 'Content' },
    },
    theme: { table: { disable: true } },
    themeVariation: { table: { disable: true } },
  },
};

export const Video = {};
