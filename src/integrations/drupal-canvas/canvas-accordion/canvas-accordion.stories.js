/**
 * @file Previews an Accordion with two Canvas placements.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../../util/argsFromSchema.js';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../../util/storybookContainer.js';
import '../../../components/cta/cta.js';
import '../../../components/accordion/accordion.js';
import item from '../canvas-accordion-item/canvas-accordion-item.twig';
import schema from './canvas-accordion.component.yml';
import docs from './canvas-accordion.docs.js';
import template from './canvas-accordion.twig';

const { background, heading, show_controls } = argsFromSchema(schema.props);

export default {
  title: 'Components/Page Building/Accordion',
  tags: ['autodocs', 'experimental'],
  parameters: { docs },
  args: { background, heading, show_controls },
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
    show_controls: {
      name: 'Show Bulk Controls',
      control: 'boolean',
      table: { category: 'Behavior' },
    },
  },
  render: renderTwig(
    withStorybookContainer(
      (args) =>
        template({
          ...args,
          canvas_uuid: 'visit',
          items:
            item({
              canvas_uuid: 'meeting-point',
              heading: 'Where does the walk start?',
              answer:
                '<p>Meet at the <strong>visitor centre</strong> by the lake.</p>',
              background: 'none',
            }) +
            item({
              canvas_uuid: 'duration',
              heading: 'How long is the walk?',
              answer:
                '<p>Allow two hours, including a stop to watch the birds.</p>',
              background: 'none',
            }),
        }),
      { componentWidth: 'full', spacing: 'none' },
    ),
    { context: storybookContainerContext },
  ),
};

export const Accordion = {};
