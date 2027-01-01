/**
 * @file Previews an Accordion Item inside its Canvas parent.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../../util/argsFromSchema.js';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../../util/storybookContainer.js';
import '../../../components/cta/cta.js';
import '../../../components/accordion/accordion.js';
import accordion from '../canvas-accordion/canvas-accordion.twig';
import schema from './canvas-accordion-item.component.yml';
import docs from './canvas-accordion-item.docs.js';
import template from './canvas-accordion-item.twig';

const { background, heading, answer } = argsFromSchema(schema.props);

export default {
  title: 'Components/Page Building/Accordion Item',
  tags: ['autodocs', 'experimental'],
  parameters: { docs },
  args: { background, heading, answer },
  argTypes: {
    background: {
      name: 'Background',
      control: 'select',
      options: schema.props.properties.background.enum,
      table: { category: 'Appearance' },
    },
    heading: {
      name: 'Question',
      control: 'text',
      table: { category: 'Content' },
    },
    answer: {
      name: 'Answer',
      control: 'text',
      table: { category: 'Content' },
    },
  },
  render: renderTwig(
    withStorybookContainer(
      (args) =>
        accordion({
          canvas_uuid: 'walk',
          heading: 'Before your visit',
          background: 'none',
          items: template({
            ...args,
            canvas_uuid: 'start',
          }),
        }),
      { componentWidth: 'full', spacing: 'none' },
    ),
    { context: storybookContainerContext },
  ),
};

export const AccordionItem = {};
