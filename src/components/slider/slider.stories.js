/**
 * @file Presents the Slider component controls in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import schema from './slider.component.yml';
import docs from './slider.docs.js';
import './slider.js';
import template from './slider.twig';

const { properties } = schema.props;
const widthControls = createContainerWidthControls({
  componentName: 'Slider',
  defaultWidth: properties.slider__width.default,
});
const themeControls = createContainerThemeControls({ componentName: 'Slider' });
const {
  slider__slides_per_view,
  slider__controls,
  slider__pager,
  slider__loop,
  slider__autoplay,
  slider__autoplay_delay,
  ...fixture
} = argsFromSchema(schema.props);
const appearance = { category: 'Appearance' };
const content = { category: 'Content' };
const behavior = { category: 'Behavior' };
const ready = '[data-slider-ready]';
// Optional examples are available when their components are installed.
const slideComponents = import.meta.env
  ? import.meta.glob(
      [
        '../media-box/media-box.twig',
        '../teaser/teaser.twig',
        '../video/video.js',
      ],
      { eager: true },
    )
  : {};
const mediaBoxTemplate =
  slideComponents['../media-box/media-box.twig']?.default;
const teaserTemplate = slideComponents['../teaser/teaser.twig']?.default;

const photoPath = './assets/images/example/gallery';
const photoCredit =
  'Earth Science and Remote Sensing Unit, NASA Johnson Space Center';
const photos = [
  {
    file: 'namib-dunes',
    title: 'Linear dunes of the Namib Sand Sea',
    article: 'linear-dunes-namib-sand-sea-89136',
    height: 1065,
    alt: 'Parallel sand ridges and their shadows in the Namib Desert',
    caption: 'Late sunlight traces the dunes of the Namib Sand Sea.',
  },
  {
    file: 'caribbean',
    title: 'The Caribbean through the cupola',
    article: 'cupola-over-the-caribbean-147296',
    height: 1067,
    alt: 'Turquoise shallows around the Bahamas framed by a space station window',
    caption: 'The Caribbean from the International Space Station cupola.',
  },
  {
    file: 'patagonia',
    title: 'Glacial lakes in Patagonia',
    article: 'southern-patagonia-ice-field-83249',
    height: 1065,
    alt: 'A band of white ice above blue lakes and rugged mountains in Patagonia',
    caption: 'The Southern Patagonia Ice Field crosses the Andes.',
  },
  {
    file: 'amazon-river',
    title: 'The Amazon in sunglint',
    article: 'amazon-meanders-in-sunglint-92370',
    height: 1065,
    alt: 'Bright bends of the Amazon River winding through dark forest',
    caption: 'Sunlight reflects off the Amazon and its former channels.',
  },
  {
    file: 'aurora',
    title: 'Aurora over Central Asia',
    article: 'purple-haze-aurora',
    height: 1067,
    alt: 'Green and purple aurora above the curved horizon and scattered city lights',
    caption: 'An aurora arcs over Central Asia.',
  },
  {
    file: 'coatepeque',
    title: 'Lake Coatepeque’s volcanic basin',
    article: 'lake-coatepeque',
    height: 1116,
    alt: 'Blue Lake Coatepeque surrounded by steep green slopes',
    caption: 'Lake Coatepeque fills part of a volcanic caldera in El Salvador.',
  },
  {
    file: 'monterrey',
    title: 'Monterrey amid mountains',
    article: 'monterrey-amid-mountains',
    height: 1067,
    alt: 'Monterrey’s pale city blocks between long green mountain ridges',
    caption: 'Monterrey meets the folded ridges of the Sierra Madre Oriental.',
  },
  {
    file: 'mount-st-helens',
    title: 'The crater of Mount St. Helens',
    article: 'mount-st-helens-october-2008-36298',
    height: 1067,
    alt: 'Mount St. Helens’ open crater above forest and rocky channels',
    caption: 'Mount St. Helens seen from orbit in October 2008.',
  },
];
const flowerVideo = {
  media_box__type: 'video',
  media_box__video: {
    title: 'A bee approaching a flower',
    caption: 'A bee moves over the petals of a flower.',
    sources: [
      {
        src: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
        type: 'video/mp4',
      },
      {
        src: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.webm',
        type: 'video/webm',
      },
    ],
    tracks: [
      {
        src: './assets/video/flower.en.vtt',
        kind: 'captions',
        srclang: 'en',
        label: 'English',
        default: true,
      },
    ],
  },
};
const mediaFixtures = photos
  .slice(0, 7)
  .map(({ file, height, alt, caption }) => ({
    media_box__type: 'image',
    media_box__width: 'full',
    media_box__spacing: 'none',
    media_box__image: {
      src: `${photoPath}/${file}.webp`,
      width: 1600,
      height: height,
      alt: alt,
      caption: caption,
      credit: photoCredit,
    },
  }));
mediaFixtures.splice(2, 0, {
  media_box__width: 'full',
  media_box__spacing: 'none',
  ...flowerVideo,
});

const contentFixtures = {
  media: {
    heading: 'A closer look at Earth',
    introduction:
      'Explore photographs from orbit and a close-up view of a pollinator.',
    ...(mediaBoxTemplate
      ? { template: mediaBoxTemplate, items: mediaFixtures }
      : {
          introduction: 'Explore photographs from orbit.',
          template: ({ file, height, alt, caption }) => `<figure>
            <img src="${photoPath}/${file}.webp" alt="${alt}" width="1600" height="${height}">
            <figcaption>${caption} ${photoCredit}.</figcaption>
          </figure>`,
          items: photos,
        }),
  },
  teasers: {
    heading: 'Earth from orbit',
    introduction:
      'Explore stories about landscapes and weather photographed from the space station.',
    template: teaserTemplate,
    items: photos.map(({ file, height, title, article, alt, caption }) => ({
      teaser__id: file,
      teaser__style: 'card',
      teaser__heading_level: 3,
      teaser__heading: title,
      teaser__content: caption,
      teaser__url: `https://science.nasa.gov/earth/earth-observatory/${article}/`,
      teaser__image: {
        src: `${photoPath}/${file}.webp`,
        width: 1600,
        height: height,
        alt: alt,
        credit: photoCredit,
      },
    })),
  },
};

export default {
  title: 'Components/Slider',
  tags: ['autodocs', 'experimental'],
  parameters: {
    docs,
    percy: {
      waitForSelector: ready,
      additionalSnapshots: [
        ...(teaserTemplate
          ? [
              {
                name: 'Components/Slider: Teasers',
                args: { slideContent: 'teasers' },
              },
            ]
          : []),
        {
          name: 'Components/Slider: Active State Pager',
          args: { slider__pager: 'active-state' },
          waitForSelector: `${ready} .js-slider__dot[aria-current="true"]`,
        },
        {
          name: 'Components/Slider: Current Total Pager',
          args: {
            slider__controls: 'stacked',
            slider__pager: 'current-total',
          },
        },
      ],
    },
  },
  render: renderTwig(
    ({ width, theme, themeVariation, slideCount, slideContent, ...args }) => {
      const {
        heading,
        introduction,
        items,
        template: slideTemplate,
      } = teaserTemplate
        ? contentFixtures[slideContent]
        : contentFixtures.media;
      return template({
        ...fixture,
        ...args,
        slider__id: 'earth-from-orbit-slider',
        slider__heading: heading,
        slider__text: introduction,
        slider__width: width,
        slider__theme: theme,
        slider__theme__variation: themeVariation,
        slider__show_background: true,
        slider__items: items.slice(0, slideCount).map((props) => ({
          content: slideTemplate(props),
        })),
      });
    },
  ),
  args: {
    slider__slides_per_view,
    slider__controls,
    slider__pager,
    ...themeControls.args,
    ...widthControls.args,
    slideCount: 6,
    slideContent: 'media',
    slider__loop,
    slider__autoplay,
    slider__autoplay_delay,
  },
  argTypes: {
    slider__slides_per_view: {
      name: 'Slider Slides Per View',
      control: 'select',
      options: properties.slider__slides_per_view.enum.filter(Boolean),
      table: appearance,
    },
    slider__controls: {
      name: 'Slider Controls',
      control: {
        type: 'select',
        labels: { none: 'None', inline: 'Inline', stacked: 'Stacked' },
      },
      options: properties.slider__controls.enum.filter(Boolean),
      table: appearance,
    },
    slider__pager: {
      name: 'Slider Pager',
      control: {
        type: 'select',
        labels: {
          none: 'None',
          'current-total': 'Current / Total',
          'active-state': 'Active State',
        },
      },
      options: properties.slider__pager.enum.filter(Boolean),
      table: appearance,
    },
    ...themeControls.argTypes,
    ...widthControls.argTypes,
    slideCount: {
      name: 'Slider Slides',
      control: { type: 'range', min: 1, max: 8, step: 1 },
      table: content,
    },
    slideContent: {
      name: 'Slider Content',
      control: {
        type: 'select',
        labels: { media: 'Media', teasers: 'Teasers' },
      },
      options: teaserTemplate ? ['media', 'teasers'] : ['media'],
      table: content,
    },
    slider__loop: {
      name: 'Slider Loop',
      control: 'boolean',
      table: behavior,
    },
    slider__autoplay: {
      name: 'Slider Autoplay',
      control: 'boolean',
      table: behavior,
    },
    slider__autoplay_delay: {
      name: 'Slider Autoplay Delay',
      description: 'Delay between slides, in milliseconds.',
      control: {
        type: 'number',
        min: properties.slider__autoplay_delay.minimum,
        step: 500,
      },
      if: { arg: 'slider__autoplay', truthy: true },
      table: behavior,
    },
  },
};

export const Slider = {};
