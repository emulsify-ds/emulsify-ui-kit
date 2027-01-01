/**
 * @file Preview the Hero available to Drupal Canvas editors.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../../util/argsFromSchema.js';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../../util/storybookContainer.js';
import '../../../components/hero/hero.js';
import schema from './canvas-hero.component.yml';
import docs from './canvas-hero.docs.js';
import template from './canvas-hero.twig';

const { background, layout, heading, body } = argsFromSchema(schema.props);

export default {
  title: 'Components/Page Building/Hero',
  tags: ['autodocs', 'experimental'],
  parameters: { docs },
  args: {
    background,
    layout,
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
    layout: {
      name: 'Image Position',
      control: 'select',
      options: schema.props.properties.layout.enum,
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
            src: './assets/images/example/gallery/aurora.webp',
            alt: 'A purple aurora above the horizon',
            width: 1080,
            height: 720,
          },
        }),
      { componentWidth: 'full', spacing: 'none' },
    ),
    { context: storybookContainerContext },
  ),
};

export const Hero = {};
