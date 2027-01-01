/**
 * @file Previews a Canvas Card with a photo and a linked heading.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../../util/argsFromSchema.js';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../../util/storybookContainer.js';
import schema from './canvas-card.component.yml';
import docs from './canvas-card.docs.js';
import template from './canvas-card.twig';

const { background, heading, summary } = argsFromSchema(schema.props);

export default {
  title: 'Components/Page Building/Card',
  tags: ['autodocs', 'experimental'],
  parameters: { docs },
  args: { background, heading, summary, link_url: '#amazon' },
  argTypes: {
    background: {
      name: 'Background',
      control: 'select',
      options: schema.props.properties.background.enum,
      table: { category: 'Appearance' },
    },
    heading: {
      name: 'Heading',
      control: 'text',
      table: { category: 'Content' },
    },
    summary: {
      name: 'Summary',
      control: 'text',
      table: { category: 'Content' },
    },
    link_url: {
      name: 'Destination',
      control: 'text',
      table: { category: 'Content' },
    },
  },
  render: renderTwig(
    withStorybookContainer(
      (args) =>
        template({
          ...args,
          image: {
            src: './assets/images/example/gallery/amazon-river.webp',
            alt: 'Sunlight reflected in winding channels between forested islands',
            width: 1080,
            height: 719,
          },
        }),
      { componentWidth: 'narrow' },
    ),
    { context: storybookContainerContext },
  ),
};

export const Card = {};
