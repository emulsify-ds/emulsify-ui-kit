/**
 * @file Previews Teaser treatments and grids of cards and postcards.
 */

import { renderTwig } from '@emulsify/core/storybook';
import containerTwig from '../../../layout/container/container.twig';
import gridTwig from '../../../layout/grid/grid.twig';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../../util/storybookContainer.js';
import { createContainerWidthControls } from '../../../util/storybookContainerControls.js';
import teaserTwig from '../teaser.twig';
import teaserGridTwig from './_teaser-grid.twig';

export default {
  title: 'Components/Teaser/Examples',
  tags: ['!autodocs'],
};

/**
 * Creates a preview with no content or style controls.
 *
 * @param {string} snapshotName - Name used for the Percy snapshot.
 * @param {object} props - Fixed example content.
 * @returns {object} The example story.
 */
function example(snapshotName, props) {
  return {
    parameters: { percy: { name: `Components/Teaser: ${snapshotName}` } },
    render: renderTwig(
      withStorybookContainer(() => teaserTwig(props), {
        componentWidth: 'narrow',
      }),
      { context: storybookContainerContext },
    ),
  };
}

export const Event = example('Event', {
  teaser__preset: 'event',
  teaser__style: 'minimal',
  teaser__layout: 'inline',
  teaser__media__shape: 'square',
  teaser__media__alignment: 'left',
  teaser__heading: 'Mount St. Helens field workshop',
  teaser__content:
    'Join a guided walk to learn how plants and wildlife return after an eruption.',
  teaser__url: './?path=/story/examples-event-page--event-page',
  teaser__date: {
    datetime: '2027-06-12',
    label: 'June 12, 2027',
  },
  teaser__meta: [
    { label: 'Time', value: '10:00 a.m.', icon: 'clock' },
    { label: 'Location', value: 'Mount St. Helens', icon: 'location' },
  ],
  teaser__ctas: [{ content: 'View workshop', icon: 'arrow-right' }],
  teaser__image: {
    src: 'assets/images/example/gallery/mount-st-helens-thumb.webp',
    alt: 'A satellite view of Mount St. Helens',
    width: 600,
    height: 400,
  },
});

// Keep the Percy baseline for the renamed Publication story.
export const NewsPost = example('Publication', {
  teaser__style: 'postcard',
  teaser__layout: 'stacked',
  teaser__media__shape: 'landscape',
  teaser__overline: 'News',
  teaser__heading: 'A new look at Patagonia’s glacial lakes',
  teaser__content:
    'A photograph taken from the International Space Station shows meltwater lakes along the ice field’s eastern edge.',
  teaser__url: './?path=/story/components-gallery--gallery',
  teaser__ctas: [{ content: 'View the photo gallery', icon: 'arrow-right' }],
  teaser__image: {
    src: 'assets/images/example/gallery/patagonia-thumb.webp',
    alt: 'Glacial lakes below the Patagonian ice field',
    width: 600,
    height: 400,
  },
});

export const Profile = example('Profile', {
  teaser__preset: 'profile',
  teaser__style: 'card',
  teaser__heading: 'Eara Mclusky',
  teaser__subheading: 'Science outreach coordinator',
  teaser__content: 'Eara runs workshops that make science easier to explore.',
  teaser__url: './?path=/story/examples-home--home',
  teaser__image: {
    src: 'assets/images/example/watch-Image.png',
    alt: '',
    decorative: true,
    width: 300,
    height: 300,
  },
  teaser__links: [
    { content: 'Email', url: 'mailto:eara@example.org', icon: 'mail' },
    { content: 'Call', url: 'tel:+12025550123', icon: 'call' },
    {
      content: 'Projects',
      url: './?path=/story/examples-listing-page--listing-page',
      icon: 'link',
    },
  ],
});

// Keep the Percy baseline for the renamed Result story.
export const SearchResult = example('Result', {
  teaser__preset: 'result',
  teaser__style: 'minimal',
  teaser__layout: 'inline',
  teaser__media__shape: 'square',
  teaser__media__alignment: 'right',
  teaser__show_media: true,
  teaser__heading: 'Aurora photography from the space station',
  teaser__summary_content:
    '<p><mark>Aurora</mark> photographs show glowing bands of light above Earth’s horizon.</p>',
  teaser__url: './?path=/story/components-gallery--gallery',
  teaser__display_url: 'example.org › galleries › earth-from-orbit',
  teaser__image: {
    src: 'assets/images/example/gallery/aurora-thumb.webp',
    alt: 'A green aurora above Earth’s horizon',
    width: 600,
    height: 400,
  },
  teaser__meta: [
    { label: 'Type', value: 'Gallery' },
    { label: 'Updated', value: 'May 8, 2027' },
  ],
});

export const Resource = example('Resource', {
  teaser__style: 'framed',
  teaser__layout: 'stacked',
  teaser__media__shape: 'portrait',
  teaser__heading: 'Namib Sand Sea imagery',
  teaser__content:
    'Download a high-resolution photograph of the dunes for lessons on desert landforms.',
  teaser__image: {
    src: 'assets/images/example/gallery/namib-dunes-thumb.webp',
    alt: 'Parallel sand dunes in the Namib Desert',
    width: 600,
    height: 400,
  },
  teaser__file: {
    url: 'assets/images/example/gallery/namib-dunes.webp',
    type: 'WebP',
    size: '169 KB',
  },
});

// Tags are optional in installed themes.
const optionalTemplates = import.meta.env
  ? import.meta.glob('../../tags/tags.twig', { eager: true })
  : {};
const tagsTwig = optionalTemplates['../../tags/tags.twig']?.default;

const galleryStory = './?path=/story/components-gallery--gallery';

function galleryImage(name, alt) {
  return {
    src: `assets/images/example/gallery/${name}-thumb.webp`,
    alt,
    width: 600,
    height: 400,
  };
}

function renderOnBackgrounds({ colorway, colorwayVariation }) {
  const namib = galleryImage('namib-dunes', 'Dunes in the Namib Desert');
  const workshop = galleryImage(
    'mount-st-helens',
    'Mount St. Helens from orbit',
  );
  const aurora = galleryImage('aurora', 'The aurora above the Earth at night');
  const cardTags =
    tagsTwig?.({
      tags__items: [
        { title: 'Family', color: 'highlight' },
        { title: 'New', color: 'yellow' },
      ],
    }) ?? '';
  const bands = [
    {
      id: 'plain',
      title: 'On the plain page background',
      columns: 4,
      teasers: [
        {
          teaser__overline: 'News',
          teaser__heading: 'A new look at Patagonia’s glacial lakes',
          teaser__url: galleryStory,
          teaser__content:
            'See how the glacial lakes have grown in twenty years.',
          teaser__image: galleryImage(
            'patagonia',
            'Glacial lakes in Patagonia',
          ),
        },
        {
          teaser__style: 'framed',
          teaser__media__shape: 'portrait',
          teaser__overline: 'Report',
          teaser__heading: 'Namib Sand Sea imagery',
          teaser__content: 'A field guide to dune patterns.',
          teaser__file: {
            url: './assets/images/example/gallery/namib-dunes.webp',
            type: 'WebP',
          },
          teaser__image: namib,
        },
        {
          teaser__style: 'card',
          teaser__preset: 'event',
          teaser__overline: 'Field trip',
          teaser__heading: 'Mount St. Helens field workshop',
          teaser__date: { datetime: '2027-06-12', label: 'June 12, 2027' },
          teaser__meta: [
            { label: 'Time', value: '10:00 a.m.', icon: 'clock' },
            { label: 'Location', value: 'Mount St. Helens', icon: 'location' },
          ],
          teaser__links: [
            {
              content: 'Details',
              url: './?path=/story/examples-event-page--event-page',
            },
            {
              content: 'Register',
              url: './?path=/story/components-forms-kitchen-sink-form--kitchen-sink-form',
            },
          ],
          teaser__image: workshop,
        },
        {
          teaser__style: 'postcard',
          teaser__overline: 'Event',
          teaser__heading: 'Night sky Fridays',
          teaser__content: 'Join us in the planetarium from 7 to 10 p.m.',
          teaser__url: galleryStory,
          teaser__image: aurora,
        },
      ],
    },
    {
      id: 'texture',
      title: 'On a ground with the waves texture',
      texture: 'waves',
      columns: 2,
      focus: 2,
      teasers: [
        {
          teaser__style: 'spotlight',
          teaser__overline: 'Exhibition',
          teaser__heading: 'Deserts that move',
          teaser__summary_content:
            '<p>See how wind shapes the Namib Desert.</p>' + cardTags,
          teaser__image: namib,
        },
        {
          teaser__style: 'card',
          teaser__preset: 'navigation',
          teaser__layout: 'inline',
          teaser__media__shape: 'square',
          teaser__media__alignment: 'left',
          teaser__overline: 'News',
          teaser__heading: 'Monterrey, mapped from the space station',
          teaser__content: 'See how the city climbs into the Sierra Madre.',
          teaser__url: galleryStory,
          teaser__image: galleryImage(
            'monterrey',
            'Monterrey and the Sierra Madre from orbit',
          ),
        },
      ],
    },
    {
      id: 'gradient',
      title: 'On a brand gradient with the waves texture',
      texture: 'waves',
      gradient: 'option-1',
      columns: 2,
      focus: 1,
      teasers: [
        {
          teaser__style: 'postcard',
          teaser__layout: 'inline',
          teaser__media__alignment: 'left',
          teaser__overline: 'Talk',
          teaser__heading: 'Mount St. Helens, forty-seven years on',
          teaser__content: 'Learn how the forest came back after 1980.',
          teaser__url: './?path=/story/examples-event-page--event-page',
          teaser__image: workshop,
        },
        {
          teaser__style: 'postcard',
          teaser__preset: 'navigation',
          teaser__overline: 'Support',
          teaser__heading: 'Help keep the planetarium free for schools',
          teaser__content: 'Your gift funds school visits.',
          teaser__url: './?path=/story/examples-home--home',
        },
      ],
    },
    {
      id: 'dark',
      title: 'In the dark variation',
      variation: 'dark',
      columns: 3,
      teasers: [
        {
          teaser__preset: 'result',
          teaser__layout: 'inline',
          teaser__heading: 'Aurora photography from the space station',
          teaser__display_url: 'example.org › galleries › earth-from-orbit',
          teaser__content:
            'How astronauts photograph the northern lights from orbit.',
          teaser__url: galleryStory,
          teaser__meta: [{ label: 'Type', value: 'Gallery' }],
        },
        {
          teaser__style: 'card',
          teaser__preset: 'profile',
          teaser__layout: 'stacked',
          teaser__heading: 'Eara Mclusky',
          teaser__subheading: 'Science outreach coordinator',
          teaser__content:
            'Eara runs workshops that make science easier to explore.',
          teaser__image: {
            src: 'assets/images/example/watch-Image.png',
            decorative: true,
            width: 300,
            height: 300,
          },
          teaser__links: [
            { content: 'Email', url: 'mailto:eara@example.org', icon: 'mail' },
            { content: 'Call', url: 'tel:+12025550123', icon: 'call' },
          ],
        },
        {
          teaser__style: 'spotlight',
          teaser__overline: 'Gallery',
          teaser__heading: 'Reefs from the station window',
          teaser__content: 'Shallow seas glow turquoise in this series.',
          teaser__image: galleryImage(
            'caribbean',
            'A Caribbean reef from orbit',
          ),
        },
      ],
    },
  ];

  return bands
    .map(
      ({ id, title, variation, texture, gradient, columns, focus, teasers }) =>
        containerTwig({
          container__element: 'section',
          container__id: `teasers-${id}`,
          container__heading: title,
          container__colorway: colorway,
          container__colorway__variation: variation ?? colorwayVariation,
          container__width: 'wide',
          container__show_background: true,
          container__texture: texture,
          container__gradient: gradient,
          container__content: gridTwig({
            grid__columns: columns,
            grid__spacing: 'half',
            grid__type: focus ? 'focus' : 'equal',
            grid__column_focus: focus,
            grid__inner__attributes: { style: 'align-items: start' },
            grid__inner__content: teasers
              .map((teaser) => teaserTwig(teaser))
              .join(''),
          }),
        }),
    )
    .join('');
}

export const OnBackgrounds = {
  name: 'On backgrounds',
  render: renderTwig(renderOnBackgrounds, {
    context: storybookContainerContext,
  }),
};

const widthControls = createContainerWidthControls({
  componentName: 'Teaser Grid',
  defaultWidth: 'wide',
});
const gridParameters = {
  layout: 'fullscreen',
  controls: { include: ['width', 'columns'] },
};
const gridStory = {
  render: renderTwig(
    ({ colorway, colorwayVariation, ...args }) =>
      teaserGridTwig({
        ...args,
        teaser_grid__colorway: colorway,
        teaser_grid__colorway__variation: colorwayVariation,
      }),
    { context: storybookContainerContext },
  ),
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
  ...gridStory,
  // Keep the existing Percy baselines for the renamed sidebar group.
  parameters: {
    ...gridParameters,
    percy: { name: 'Examples/Teaser grid: Workshops' },
  },
  args: {
    ...widthControls.args,
    columns: 3,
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
  ...gridStory,
  parameters: {
    ...gridParameters,
    percy: {
      name: 'Examples/Teaser grid: Resources',
      additionalSnapshots: [
        { suffix: ' (Dark)', globals: { colorwayVariation: 'dark' } },
      ],
    },
  },
  args: {
    ...widthControls.args,
    columns: 2,
    heading: 'Resources for new volunteers',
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
