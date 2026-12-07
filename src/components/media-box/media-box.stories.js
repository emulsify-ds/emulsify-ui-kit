/**
 * @file Presents the Media Box component controls in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import '../video/video.js';
import schema from './media-box.component.yml';
import docs from './media-box.docs.js';
import template from './media-box.twig';

const widthControls = createContainerWidthControls({
  componentName: 'Media Box',
  defaultWidth: schema.props.properties.media_box__width.default,
});
const themeControls = createContainerThemeControls({
  componentName: 'Media Box',
});
const { media_box__type, ...fixture } = argsFromSchema(schema.props);
const imageFixture = {
  media_box__image: {
    ...fixture.media_box__image,
    width: 847,
    height: 451,
    caption: 'A camera set up for a location shoot.',
  },
};
const videoFixture = {
  media_box__heading: 'A closer look at pollinators',
  media_box__text: 'Watch how a bee moves from petal to petal.',
  media_box__video: {
    title: 'A bee on a flower',
    sources: [
      {
        src: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
        type: 'video/mp4',
      },
    ],
    tracks: [
      {
        src: 'assets/video/flower.en.vtt',
        kind: 'captions',
        srclang: 'en',
        label: 'English',
        default: true,
      },
    ],
  },
};

export default {
  title: 'Components/Media Box',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      args: { width: 'narrow' },
      additionalSnapshots: [
        {
          name: 'Components/Media Box: Video',
          args: {
            media_box__type: 'video',
            width: 'narrow',
            themeVariation: 'dark',
          },
        },
      ],
    },
  },
  render: renderTwig(({ width, theme, themeVariation, ...args }) =>
    template({
      ...fixture,
      ...(args.media_box__type === 'video' ? videoFixture : imageFixture),
      ...args,
      media_box__width: width,
      media_box__theme: theme,
      media_box__theme__variation: themeVariation,
      media_box__show_background: true,
    }),
  ),
  args: { ...widthControls.args, ...themeControls.args, media_box__type },
  argTypes: {
    ...widthControls.argTypes,
    ...themeControls.argTypes,
    media_box__type: {
      name: 'Media Type',
      control: { type: 'select', labels: { image: 'Image', video: 'Video' } },
      options: ['image', 'video'],
      table: { category: 'Content' },
    },
  },
};

export const MediaBox = {};
