/**
 * @file Preview the Text with Media available to Drupal Canvas editors.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../../util/argsFromSchema.js';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../../util/storybookContainer.js';
import schema from './canvas-text-with-media.component.yml';
import docs from './canvas-text-with-media.docs.js';
import template from './canvas-text-with-media.twig';

const { background, side, heading, body } = argsFromSchema(schema.props);

export default {
  title: 'Components/Page Building/Text with Media',
  tags: ['autodocs', 'experimental'],
  parameters: { docs },
  args: {
    background,
    side,
    heading,
    body,
  },
  argTypes: {
    background: {
      name: 'Background',
      control: 'select',
      options: schema.props.properties.background.enum,
      table: { category: 'Appearance' },
    },
    side: {
      name: 'Image Position',
      control: 'select',
      options: schema.props.properties.side.enum,
      table: { category: 'Appearance' },
    },
    heading: {
      name: 'Heading',
      control: 'text',
      table: { category: 'Content' },
    },
    body: { name: 'Text', control: 'text', table: { category: 'Content' } },
  },
  render: renderTwig(
    withStorybookContainer(
      (args) =>
        template({
          ...args,
          image: {
            src: './assets/images/example/gallery/amazon-river.webp',
            alt: 'Sunlight on a winding stretch of the Amazon River',
            width: 1080,
            height: 719,
          },
        }),
      { componentWidth: 'full', spacing: 'none' },
    ),
    { context: storybookContainerContext },
  ),
};

export const TextWithMedia = { name: 'Text with Media' };
