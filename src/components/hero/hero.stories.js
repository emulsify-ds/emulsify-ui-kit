/**
 * @file Presents the Hero component controls in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { storybookContainerContext } from '../../util/storybookContainer.js';
import {
  createContainerWidthControls,
  gradientControl,
} from '../../util/storybookContainerControls.js';
import '../video/video.js';
import schema from './hero.component.yml';
import docs from './hero.docs.js';
import template from './hero.twig';

const widthControls = createContainerWidthControls({
  componentName: 'Hero',
  defaultWidth: schema.props.properties.hero__width.default,
});
const {
  hero__gradient,
  hero__height,
  hero__media_type,
  hero__media_alignment,
  hero__ctas: actions,
  hero__video: video,
  ...fixture
} = argsFromSchema(schema.props);
const imageFixture = {
  hero__id: null,
  hero__image: {
    ...fixture.hero__image,
    src: 'assets/images/example/hero.jpg',
    width: 1440,
    height: 650,
  },
};
const videoFixture = {
  hero__heading: 'A place to grow',
  hero__text: 'Visit the community garden and explore the seasonal displays.',
  hero__id: 'community-garden',
  hero__video: {
    poster: imageFixture.hero__image.src,
    sources: [
      {
        src: './assets/video/flower.mp4',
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
const copyFixture = {
  hero__heading: 'Find your next project',
  hero__id: 'next-project',
};
const mediaFixtures = {
  image: imageFixture,
  video: videoFixture,
  none: copyFixture,
};
const videoActions = [
  { content: 'Plan a garden visit', url: '/garden' },
  actions[1],
];

export default {
  title: 'Components/Hero',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        {
          name: 'Components/Hero: Background Video',
          args: {
            hero__media_type: 'video',
            hero__height: 'tall',
            hero__media_alignment: 'left',
            videoBackground: true,
            showSecondaryCta: false,
          },
          globals: { colorwayVariation: 'dark' },
        },
        {
          name: 'Components/Hero: Copy Only',
          args: { hero__media_type: 'none', width: 'narrow' },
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
      videoBackground,
      ...args
    }) =>
      template({
        ...fixture,
        ...mediaFixtures[args.hero__media_type],
        ...args,
        hero__width: width,
        hero__colorway: colorway,
        hero__colorway__variation: colorwayVariation,
        hero__video: {
          ...video,
          ...videoFixture.hero__video,
          background: videoBackground,
        },
        hero__show_background: true,
        hero__ctas: showPrimaryCta
          ? (args.hero__media_type === 'video' ? videoActions : actions).slice(
              0,
              showSecondaryCta ? 2 : 1,
            )
          : [],
      }),
    { context: storybookContainerContext },
  ),
  args: {
    ...widthControls.args,
    hero__gradient,
    hero__height,
    hero__media_alignment,
    hero__media_type,
    showPrimaryCta: true,
    showSecondaryCta: true,
    videoBackground: video?.background ?? false,
  },
  argTypes: {
    ...widthControls.argTypes,
    hero__gradient: gradientControl,
    hero__height: {
      name: 'Hero Height',
      control: { type: 'select', labels: { auto: 'Auto', tall: 'Tall' } },
      options: ['auto', 'tall'],
      table: { category: 'Appearance' },
    },
    hero__media_alignment: {
      name: 'Media Alignment',
      control: { type: 'select', labels: { left: 'Left', right: 'Right' } },
      options: ['left', 'right'],
      if: { arg: 'hero__media_type', neq: 'none' },
      table: { category: 'Appearance' },
    },
    hero__media_type: {
      name: 'Media Type',
      control: {
        type: 'select',
        labels: { image: 'Image', video: 'Video', none: 'None' },
      },
      options: ['image', 'video', 'none'],
      table: { category: 'Content' },
    },
    showPrimaryCta: {
      name: 'Show Primary CTA',
      control: 'boolean',
      table: { category: 'Content' },
    },
    showSecondaryCta: {
      name: 'Show Secondary CTA',
      control: 'boolean',
      if: { arg: 'showPrimaryCta', truthy: true },
      table: { category: 'Content' },
    },
    videoBackground: {
      name: 'Background Video',
      control: 'boolean',
      if: { arg: 'hero__media_type', eq: 'video' },
      table: { category: 'Behavior' },
    },
  },
};

export const Hero = {};
