/**
 * @file Presents Banner composition, media, and section controls in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';

import { argsFromSchema } from '../../util/argsFromSchema.js';
import { storybookContainerContext } from '../../util/storybookContainer.js';
import { createContainerWidthControls } from '../../util/storybookContainerControls.js';
import '../video/video.js';
import schema from './banner.component.yml';
import docs from './banner.docs.js';
import { bannerGradients } from '../../util/storybook-section-states.js';
import template from './banner.twig';

const { properties } = schema.props;
const widthControls = createContainerWidthControls({
  componentName: 'Banner',
  defaultWidth: properties.banner__width.default,
});
const {
  banner__overline,
  banner__heading,
  banner__text,
  banner__alignment,
  banner__media_type,
  banner__style,
  banner__gradient,
  banner__texture,
  banner__video: video,
  banner__ctas: actions,
  ...fixture
} = argsFromSchema(schema.props);
const appearance = { category: 'Appearance' };
const content = { category: 'Content' };

export default {
  title: 'Components/Banner',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        ...bannerGradients,
        {
          suffix: ' (Sea Salt Dark)',
          globals: { colorway: 'sea-salt', colorwayVariation: 'dark' },
        },
      ],
    },
  },
  render: renderTwig(
    ({
      width,
      colorway,
      colorwayVariation,
      showPrimaryCta,
      showSecondaryCta,
      showVideoPlaceholder,
      ...args
    }) =>
      template({
        ...fixture,
        ...args,
        banner__width: width,
        banner__colorway: colorway,
        banner__colorway__variation: colorwayVariation,
        banner__video: { ...video, show_placeholder: showVideoPlaceholder },
        banner__ctas: showPrimaryCta
          ? actions.slice(0, showSecondaryCta ? 2 : 1)
          : [],
      }),
    { context: storybookContainerContext },
  ),
  args: {
    ...widthControls.args,
    banner__style,
    banner__gradient,
    banner__texture,
    banner__alignment,
    banner__overline,
    banner__heading,
    banner__text,
    banner__media_type,
    showPrimaryCta: true,
    showSecondaryCta: false,
    showVideoPlaceholder: video?.show_placeholder ?? false,
  },
  argTypes: {
    ...widthControls.argTypes,
    banner__style: {
      name: 'Banner Style',
      control: {
        type: 'select',
        labels: { 'color-block': 'Color Block', overlay: 'Overlay' },
      },
      options: properties.banner__style.enum.filter(Boolean),
      table: appearance,
    },
    banner__gradient: {
      name: 'Brand Gradient',
      control: 'boolean',
      table: appearance,
    },
    banner__texture: {
      name: 'Banner Texture',
      control: {
        type: 'select',
        labels: {
          none: 'None',
          waves: 'Waves',
          blueprint: 'Blueprint',
          'dot-grid': 'Dot Grid',
          contour: 'Contour',
        },
      },
      options: properties.banner__texture.enum.filter(Boolean),
      table: appearance,
    },
    banner__alignment: {
      name: 'Banner Alignment',
      description:
        'Aligns the copy and actions and positions the Overlay panel on wider sections.',
      control: {
        type: 'select',
        labels: { left: 'Left', center: 'Center', right: 'Right' },
      },
      options: properties.banner__alignment.enum.filter(Boolean),
      table: appearance,
    },
    banner__overline: {
      name: 'Overline',
      control: 'text',
      table: content,
    },
    banner__heading: {
      name: 'Heading',
      control: 'text',
      table: content,
    },
    banner__text: {
      name: 'Description',
      control: 'text',
      table: content,
    },
    banner__media_type: {
      name: 'Media Type',
      control: {
        type: 'select',
        labels: { image: 'Image', video: 'Video', none: 'None' },
      },
      options: properties.banner__media_type.enum.filter(Boolean),
      table: content,
    },
    showPrimaryCta: {
      name: 'Show Primary CTA',
      control: 'boolean',
      table: content,
    },
    showSecondaryCta: {
      name: 'Show Secondary CTA',
      control: 'boolean',
      if: { arg: 'showPrimaryCta', truthy: true },
      table: content,
    },
    showVideoPlaceholder: {
      name: 'Show Video Placeholder',
      description: 'Shows a play placeholder for Color Block video only.',
      control: 'boolean',
      if: { arg: 'banner__media_type', eq: 'video' },
      table: { category: 'Behavior' },
    },
  },
};

export const Banner = {};
