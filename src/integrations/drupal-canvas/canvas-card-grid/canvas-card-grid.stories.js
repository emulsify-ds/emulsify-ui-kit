/**
 * @file Previews a Canvas Card Grid with three destinations.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../../util/argsFromSchema.js';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../../util/storybookContainer.js';
import card from '../canvas-card/canvas-card.twig';
import schema from './canvas-card-grid.component.yml';
import docs from './canvas-card-grid.docs.js';
import template from './canvas-card-grid.twig';

const { background, columns, heading } = argsFromSchema(schema.props);
const destinations = [
  {
    heading: 'The Amazon River',
    summary: 'Follow the bends of the river through the rainforest.',
    link_url: '#amazon',
    image: {
      src: './assets/images/example/gallery/amazon-river.webp',
      alt: 'Sunlight reflected in winding channels between forested islands',
      width: 1080,
      height: 719,
    },
  },
  {
    heading: 'The Caribbean',
    summary: 'See the islands from the International Space Station.',
    link_url: '#caribbean',
    image: {
      src: './assets/images/example/gallery/caribbean.webp',
      alt: 'A porthole framing turquoise waters',
      width: 1080,
      height: 720,
    },
  },
  {
    heading: 'Lake Coatepeque',
    summary: 'Find out how a volcanic eruption shaped this lake.',
    link_url: '#lake',
    image: {
      src: './assets/images/example/gallery/coatepeque.webp',
      alt: 'Blue water inside the rim of a crater',
      width: 1080,
      height: 753,
    },
  },
];

export default {
  title: 'Components/Page Building/Card Grid',
  tags: ['autodocs', 'experimental'],
  parameters: { docs },
  args: { background, columns, heading },
  argTypes: {
    background: {
      name: 'Background',
      control: 'select',
      options: schema.props.properties.background.enum,
      table: { category: 'Appearance' },
    },
    columns: {
      name: 'Maximum Columns',
      control: 'select',
      options: schema.props.properties.columns.enum,
      table: { category: 'Appearance' },
    },
    heading: {
      name: 'Heading',
      control: 'text',
      table: { category: 'Content' },
    },
  },
  render: renderTwig(
    withStorybookContainer(
      (args) =>
        template({
          ...args,
          cards: destinations
            .map((data) => card({ ...data, background: 'none' }))
            .join(''),
        }),
      { componentWidth: 'full', spacing: 'none' },
    ),
    { context: storybookContainerContext },
  ),
};

export const CardGrid = {};
