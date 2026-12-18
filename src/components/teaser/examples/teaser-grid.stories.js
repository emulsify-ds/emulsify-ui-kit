/**
 * @file Presents grids of cards and text-only postcards alongside the Teaser examples.
 */

import { renderTwig } from '@emulsify/core/storybook';

import { storybookContainerContext } from '../../../util/storybookContainer.js';
import { createContainerWidthControls } from '../../../util/storybookContainerControls.js';
import teaserGridTwig from './_teaser-grid.twig';

const widthControls = createContainerWidthControls({
  componentName: 'Teaser Grid',
});

export default {
  title: 'Components/Teaser/Examples',
  tags: ['!autodocs'],
  parameters: {
    layout: 'fullscreen',
    controls: { include: ['width', 'columns'] },
  },
  render: renderTwig(
    ({ colorway, colorwayVariation, ...args }) =>
      teaserGridTwig({
        ...args,
        teaser_grid__colorway: colorway,
        teaser_grid__colorway__variation: colorwayVariation,
      }),
    { context: storybookContainerContext },
  ),
  args: {
    ...widthControls.args,
    width: 'wide',
    columns: 3,
  },
  argTypes: {
    ...widthControls.argTypes,
    columns: {
      name: 'Teaser Grid Columns',
      control: { type: 'range', min: 1, max: 6, step: 1 },
      table: { category: 'Appearance' },
    },
  },
};

export const Workshops = {
  // Keep the existing Percy baselines for the renamed sidebar group.
  parameters: { percy: { name: 'Examples/Teaser grid: Workshops' } },
  args: {
    heading: 'Upcoming workshops',
    teasers: [
      {
        teaser__heading: 'Film photography basics',
        teaser__overline: 'Workshop',
        teaser__url: '/workshops/film-photography',
        teaser__content:
          'Learn to load film, set exposure, and compose a shot.',
        teaser__image: {
          src: 'assets/images/example/basic-camera-image.png',
          alt: 'A film camera on a tripod',
        },
        teaser__meta: [{ label: 'Duration', value: '90 minutes' }],
        teaser__style: 'card',
        teaser__ctas: [
          { content: 'See workshop details', icon: 'arrow-right' },
        ],
      },
      {
        teaser__heading: 'Write a short story',
        teaser__overline: 'Workshop',
        teaser__url: '/workshops/short-stories',
        teaser__content: 'Turn an everyday observation into a short story.',
        teaser__meta: [{ label: 'Duration', value: '60 minutes' }],
        teaser__style: 'card',
        teaser__ctas: [
          { content: 'See workshop details', icon: 'arrow-right' },
        ],
      },
      {
        teaser__heading: 'Draw with ink',
        teaser__overline: 'Workshop',
        teaser__url: '/workshops/ink-drawing',
        teaser__content: 'Practice mark making with a pen and brush.',
        teaser__meta: [{ label: 'Duration', value: '90 minutes' }],
        teaser__style: 'card',
        teaser__ctas: [
          { content: 'See workshop details', icon: 'arrow-right' },
        ],
      },
    ],
  },
};

export const Resources = {
  parameters: {
    percy: {
      name: 'Examples/Teaser grid: Resources',
      additionalSnapshots: [
        { suffix: ' (Dark)', globals: { colorwayVariation: 'dark' } },
      ],
    },
  },
  args: {
    heading: 'Resources for new volunteers',
    columns: 2,
    teasers: [
      {
        teaser__heading: 'Plan your first shift',
        teaser__url: '/volunteer/first-shift',
        teaser__content:
          'Review what to bring and where to meet your shift leader.',
        teaser__style: 'postcard',
      },
      {
        teaser__heading: 'Explore training resources',
        teaser__url: '/volunteer/training',
        teaser__content: 'Find the training materials for your volunteer role.',
        teaser__style: 'postcard',
      },
    ],
  },
};
