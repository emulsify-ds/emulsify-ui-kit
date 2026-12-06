/**
 * @file Presents the Video story and its player controls in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';

import { argsFromSchema } from '../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import schema from './video.component.yml';
import docs from './video.docs.js';
import './video.js';
import videoTwig from './video.twig';

const widthControls = createContainerWidthControls({ componentName: 'Video' });
const themeControls = createContainerThemeControls({ componentName: 'Video' });
const {
  video__aspect_ratio,
  video__type,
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
    withStorybookContainer(
      ({
        video__aspect_ratio,
        video__type,
        video__show_placeholder,
        video__show_caption,
        video__caption,
        video__show_credit,
        video__credit,
      }) =>
        videoTwig({
          ...videoFixture,
          video__aspect_ratio,
          video__type,
          video__show_placeholder,
          video__show_caption,
          video__caption,
          video__show_credit,
          video__credit,
          video__title:
            video__type === 'embed'
              ? 'Component-Based Theming in Drupal'
              : 'Bee on a flower',
        }),
    ),
  ),
  args: {
    video__aspect_ratio,
    ...widthControls.args,
    ...themeControls.args,
    video__type,
    video__show_placeholder,
    video__show_caption,
    video__caption,
    video__show_credit,
    video__credit,
  },
  argTypes: {
    video__aspect_ratio: {
      name: 'Aspect Ratio',
      control: 'select',
      options: schema.props.properties.video__aspect_ratio.enum.filter(Boolean),
      table: { category: 'Appearance' },
    },
    ...widthControls.argTypes,
    ...themeControls.argTypes,
    video__type: {
      name: 'Video Type',
      control: { type: 'select', labels: { html5: 'HTML5', embed: 'Embed' } },
      options: schema.props.properties.video__type.enum.filter(Boolean),
      table: { category: 'Content' },
    },
    video__show_placeholder: {
      name: 'Show Placeholder',
      control: 'boolean',
      table: { category: 'Content' },
    },
    video__show_caption: {
      name: 'Show Caption',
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
      name: 'Show Credit',
      control: 'boolean',
      table: { category: 'Content' },
    },
    video__credit: {
      name: 'Credit',
      control: 'text',
      if: { arg: 'video__show_credit', truthy: true },
      table: { category: 'Content' },
    },
  },
};

export const Video = {};
