/**
 * @file Previews an image collection in the themed Gallery section.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import '../offcanvas/offcanvas.js';
import schema from './gallery.component.yml';
import docs from './gallery.docs.js';
import './gallery.js';
import template from './gallery.twig';

const { properties } = schema.props;
const widthControls = createContainerWidthControls({
  componentName: 'Gallery',
  defaultWidth: properties.gallery__width.default,
});
const themeControls = createContainerThemeControls({
  componentName: 'Gallery',
});
const {
  gallery__type,
  gallery__image_ratio,
  gallery__columns,
  gallery__slides_per_view,
  gallery__controls,
  gallery__pager,
  gallery__loop,
  gallery__autoplay,
  gallery__autoplay_delay,
  ...fixture
} = argsFromSchema(schema.props);
const appearance = { category: 'Appearance' };
const behavior = { category: 'Behavior' };
const sliderOnly = { arg: 'gallery__type', eq: 'slider' };
const photoPath = './assets/images/example/gallery';
const photoCredit =
  'Earth Science and Remote Sensing Unit, NASA Johnson Space Center';
const photos = [
  {
    file: 'namib-dunes',
    height: 1065,
    alt: 'Parallel sand ridges and their shadows in the Namib Desert',
    caption: 'Late sunlight traces the dunes of the Namib Sand Sea.',
  },
  {
    file: 'caribbean',
    height: 1067,
    alt: 'Turquoise shallows around the Bahamas framed by a space station window',
    caption: 'The Caribbean from the International Space Station cupola.',
  },
  {
    file: 'patagonia',
    height: 1065,
    alt: 'A band of white ice above blue lakes and rugged mountains in Patagonia',
    caption: 'The Southern Patagonia Ice Field crosses the Andes.',
  },
  {
    file: 'amazon-river',
    height: 1065,
    alt: 'Bright bends of the Amazon River winding through dark forest',
    caption: 'Sunlight reflects off the Amazon and its former channels.',
  },
  {
    file: 'aurora',
    height: 1067,
    alt: 'Green and purple aurora above the curved horizon and scattered city lights',
    caption: 'An aurora arcs over Central Asia.',
  },
  {
    file: 'coatepeque',
    height: 1116,
    thumbnailHeight: 419,
    alt: 'Blue Lake Coatepeque surrounded by steep green slopes',
    caption: 'Lake Coatepeque fills part of a volcanic caldera in El Salvador.',
  },
  {
    file: 'monterrey',
    height: 1067,
    alt: 'Monterrey’s pale city blocks between long green mountain ridges',
    caption: 'Monterrey meets the folded ridges of the Sierra Madre Oriental.',
  },
  {
    file: 'mount-st-helens',
    height: 1067,
    alt: 'Mount St. Helens’ open crater above forest and rocky channels',
    caption: 'Mount St. Helens seen from orbit in October 2008.',
  },
];
const galleryItems = photos.map(
  ({ file, height, thumbnailHeight = 400, alt, caption }) => {
    const full = `${photoPath}/${file}.webp`;
    const thumbnail = `${photoPath}/${file}-thumb.webp`;
    return {
      image__src: full,
      image__srcset: `${thumbnail} 600w, ${full} 1600w`,
      image__width: 1600,
      image__height: height,
      image__alt: alt,
      image__caption: caption,
      image__credit: photoCredit,
      thumbnail__src: thumbnail,
      thumbnail__srcset: `${thumbnail} 600w`,
      thumbnail__width: 600,
      thumbnail__height: thumbnailHeight,
    };
  },
);

export default {
  title: 'Components/Gallery',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      waitForSelector: '.js-gallery [data-offcanvas-ready]',
      additionalSnapshots: [
        {
          name: 'Components/Gallery: Slider',
          args: { gallery__type: 'slider', gallery__pager: 'active-state' },
          waitForSelector: '[data-gallery-ready]',
        },
      ],
    },
  },
  render: renderTwig(
    ({ width, theme, themeVariation, imageCount, showCaptions, ...args }) =>
      template({
        ...fixture,
        ...args,
        gallery__id: 'earth-from-orbit',
        gallery__heading: 'Earth from orbit',
        gallery__text:
          'Explore dunes, waterways, and mountains photographed from the International Space Station.',
        gallery__width: width,
        gallery__theme: theme,
        gallery__theme__variation: themeVariation,
        gallery__bg_color: true,
        gallery__items: galleryItems
          .slice(0, imageCount)
          .map((image) =>
            showCaptions
              ? image
              : { ...image, image__caption: null, image__credit: null },
          ),
      }),
  ),
  args: {
    gallery__type,
    gallery__image_ratio,
    gallery__columns,
    gallery__slides_per_view,
    gallery__controls,
    gallery__pager,
    ...themeControls.args,
    ...widthControls.args,
    imageCount: 6,
    showCaptions: true,
    gallery__loop,
    gallery__autoplay,
    gallery__autoplay_delay,
  },
  argTypes: {
    gallery__type: {
      name: 'Gallery Type',
      control: { type: 'select', labels: { grid: 'Grid', slider: 'Slider' } },
      options: properties.gallery__type.enum.filter(Boolean),
      table: appearance,
    },
    gallery__image_ratio: {
      name: 'Gallery Image Ratio',
      control: { type: 'select', labels: { original: 'Original' } },
      options: properties.gallery__image_ratio.enum.filter(Boolean),
      table: appearance,
    },
    gallery__columns: {
      name: 'Gallery Columns',
      control: 'select',
      options: properties.gallery__columns.enum.filter(Boolean),
      if: { arg: 'gallery__type', eq: 'grid' },
      table: appearance,
    },
    gallery__slides_per_view: {
      name: 'Gallery Slides Per View',
      control: 'select',
      options: properties.gallery__slides_per_view.enum.filter(Boolean),
      if: sliderOnly,
      table: appearance,
    },
    gallery__controls: {
      name: 'Gallery Slider Controls',
      control: {
        type: 'select',
        labels: { none: 'None', inline: 'Inline', stacked: 'Stacked' },
      },
      options: properties.gallery__controls.enum.filter(Boolean),
      if: sliderOnly,
      table: appearance,
    },
    gallery__pager: {
      name: 'Gallery Pager',
      control: {
        type: 'select',
        labels: {
          none: 'None',
          'current-total': 'Current/Total',
          'active-state': 'Active State',
        },
      },
      options: properties.gallery__pager.enum.filter(Boolean),
      if: sliderOnly,
      table: appearance,
    },
    ...themeControls.argTypes,
    ...widthControls.argTypes,
    imageCount: {
      name: 'Gallery Images',
      control: { type: 'range', min: 1, max: 8, step: 1 },
      table: { category: 'Content' },
    },
    showCaptions: {
      name: 'Gallery Captions',
      description: 'Show image captions and photo credits.',
      control: 'boolean',
      table: { category: 'Content' },
    },
    gallery__loop: {
      name: 'Gallery Loop',
      control: 'boolean',
      if: sliderOnly,
      table: behavior,
    },
    gallery__autoplay: {
      name: 'Gallery Autoplay',
      control: 'boolean',
      if: sliderOnly,
      table: behavior,
    },
    gallery__autoplay_delay: {
      name: 'Gallery Autoplay Delay',
      description: 'Delay between slides, in milliseconds.',
      control: {
        type: 'number',
        min: properties.gallery__autoplay_delay.minimum,
        step: 500,
      },
      if: { arg: 'gallery__autoplay', truthy: true },
      table: behavior,
    },
  },
};

export const Gallery = {};
