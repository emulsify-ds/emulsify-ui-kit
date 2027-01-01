/**
 * @file Preview the Callout available to Drupal Canvas editors.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../../util/argsFromSchema.js';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../../util/storybookContainer.js';
import schema from './canvas-callout.component.yml';
import docs from './canvas-callout.docs.js';
import template from './canvas-callout.twig';

const { background, heading, body } = argsFromSchema(schema.props);

export default {
  title: 'Components/Page Building/Callout',
  tags: ['autodocs', 'experimental'],
  parameters: { docs },
  args: {
    background,
    heading,
    body,
    link_text: 'See the trail map',
    link_url: '#map',
  },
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
    body: { name: 'Text', control: 'text', table: { category: 'Content' } },
    link_text: {
      name: 'Link Text',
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
    withStorybookContainer(template, {
      componentWidth: 'full',
      spacing: 'none',
    }),
    { context: storybookContainerContext },
  ),
};

export const Callout = {};
