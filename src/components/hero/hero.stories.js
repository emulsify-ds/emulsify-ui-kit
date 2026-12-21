/**
 * @file Presents the Hero component controls in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { loadStorybookIcons } from '../../util/storybookIcons.js';
import { storybookContainerContext } from '../../util/storybookContainer.js';
import {
  createContainerWidthControls,
  gradientControl,
} from '../../util/storybookContainerControls.js';
import '../video/video.js';
import './hero.js';
import illustration from './examples/_illustration.twig';
import schema from './hero.component.yml';
import docs from './hero.docs.js';
import template from './hero.twig';

const widthControls = createContainerWidthControls({
  componentName: 'Hero',
  defaultWidth: schema.props.properties.hero__width.default,
});
const {
  hero__gradient,
  hero__entrance,
  hero__pointer_light,
  hero__layout,
  hero__alignment,
  hero__texture,
  hero__media_position,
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
    poster: 'assets/images/example/flower-poster.jpg',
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
  illustration: { hero__heading: 'Design in motion', hero__id: 'illustration' },
  video: videoFixture,
  none: copyFixture,
};
const videoActions = [
  { content: 'Plan a garden visit', url: '/garden' },
  actions[0],
];

export default {
  title: 'Components/Hero',
  tags: ['autodocs'],
  // A late SVG source would replace the Hero and replay its first frame.
  loaders: [() => loadStorybookIcons(['arrow-right'])],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        {
          name: 'Components/Hero: Background Video',
          args: {
            hero__media_type: 'video',
            hero__height: 'three-quarters',
            hero__media_alignment: 'left',
            videoBackground: true,
            showSecondaryCta: false,
          },
          globals: { colorwayVariation: 'dark' },
        },
        {
          name: 'Components/Hero: Illustration',
          args: { hero__media_type: 'illustration' },
        },
        {
          name: 'Components/Hero: Split',
          args: { hero__layout: 'split', hero__media_alignment: 'right' },
        },
        {
          name: 'Components/Hero: Auto',
          args: { hero__height: 'auto' },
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
        ...(args.hero__media_type === 'illustration' && {
          hero__media_type: 'image',
          hero__media_content: illustration({}),
        }),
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
    hero__layout,
    hero__height: 'full',
    hero__alignment,
    hero__texture,
    hero__media_position,
    hero__media_alignment,
    hero__media_type,
    showPrimaryCta: true,
    showSecondaryCta: true,
    hero__entrance,
    hero__pointer_light,
    videoBackground: true,
  },
  argTypes: {
    ...widthControls.argTypes,
    hero__gradient: gradientControl,
    hero__layout: {
      name: 'Hero Layout',
      control: {
        type: 'select',
        labels: { overlay: 'Overlay', split: 'Split' },
      },
      options: ['overlay', 'split'],
      table: { category: 'Appearance' },
    },
    hero__alignment: {
      name: 'Copy Alignment',
      control: {
        type: 'select',
        labels: { left: 'Left', center: 'Center', right: 'Right' },
      },
      options: ['left', 'center', 'right'],
      table: { category: 'Appearance' },
    },
    hero__texture: {
      name: 'Hero Texture',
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
      options: schema.props.properties.hero__texture.enum.filter(Boolean),
      table: { category: 'Appearance' },
    },
    hero__media_position: {
      name: 'Media Position',
      control: {
        type: 'select',
        labels: {
          center: 'Center',
          top: 'Top',
          bottom: 'Bottom',
          left: 'Left',
          right: 'Right',
        },
      },
      options:
        schema.props.properties.hero__media_position.enum.filter(Boolean),
      if: { arg: 'hero__media_type', neq: 'none' },
      table: { category: 'Appearance' },
    },
    hero__height: {
      name: 'Hero Height',
      control: {
        type: 'select',
        labels: {
          auto: 'Auto',
          half: 'Half screen',
          'three-quarters': 'Three-quarters screen',
          full: 'Full screen',
        },
      },
      options: schema.props.properties.hero__height.enum.filter(Boolean),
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
        labels: {
          image: 'Image',
          video: 'Video',
          illustration: 'Illustration',
          none: 'None',
        },
      },
      options: ['image', 'video', 'illustration', 'none'],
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
    hero__entrance: {
      name: 'Hero Entrance',
      control: 'boolean',
      table: { category: 'Behavior' },
    },
    hero__pointer_light: {
      name: 'Pointer Light',
      control: 'boolean',
      if: { arg: 'showPrimaryCta', truthy: true },
      table: { category: 'Behavior' },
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
