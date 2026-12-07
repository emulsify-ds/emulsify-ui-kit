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
const imageSlides = photos.map(({ file, height, alt, caption }) => ({
  content: `<figure>
    <img src="${photoPath}/${file}.webp" alt="${alt}" width="1600" height="${height}">
    <figcaption>${caption} ${photoCredit}.</figcaption>
  </figure>`,
}));

export default {
  title: 'Components/Slider',
  tags: ['autodocs', 'experimental'],
  parameters: {
    docs,
    percy: { waitForSelector: ready },
  },
  render: renderTwig(({ width, theme, themeVariation, slideCount, ...args }) =>
    template({
      ...fixture,
      ...args,
      slider__id: 'earth-from-orbit-slider',
      slider__heading: 'Earth from orbit',
      slider__text:
        'Explore dunes, waterways, and mountains photographed from the International Space Station.',
      slider__width: width,
      slider__theme: theme,
      slider__theme__variation: themeVariation,
      slider__bg_color: true,
      slider__items: imageSlides.slice(0, slideCount),
    }),
  ),
  args: {
    slider__slides_per_view,
    slider__controls,
    slider__pager,
    ...themeControls.args,
    ...widthControls.args,
    slideCount: 6,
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
