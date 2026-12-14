/**
 * @file Presents Process List examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { storybookContainerContext } from '../../util/storybookContainer.js';
import { createContainerWidthControls } from '../../util/storybookContainerControls.js';
import schema from './process-list.component.yml';
import docs from './process-list.docs.js';
import template from './process-list.twig';

const width = createContainerWidthControls({
  componentName: 'Process List',
  defaultWidth: schema.props.properties.process_list__width.default,
});
const fixture = argsFromSchema(schema.props);

export default {
  title: 'Components/Process List',
  tags: ['autodocs', 'experimental'],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        {
          name: 'Components/Process List: Timeline',
          args: { processListStyle: 'timeline' },
        },
      ],
    },
  },
  render: renderTwig(
    ({
      width,
      colorway,
      colorwayVariation,
      processListStyle,
      processListStart,
    }) =>
      template({
        ...fixture,
        process_list__width: width,
        process_list__colorway: colorway,
        process_list__colorway__variation: colorwayVariation,
        process_list__show_background: true,
        process_list__id: 'community-garden-application',
        process_list__style: processListStyle,
        process_list__start: Number.isInteger(processListStart)
          ? processListStart
          : fixture.process_list__start,
        ...(processListStyle === 'timeline' && {
          process_list__heading: 'Application timeline',
          process_list__text:
            '<p>Keep track of key dates for this year’s community garden application.</p>',
        }),
      }),
    { context: storybookContainerContext },
  ),
  args: {
    ...width.args,
    processListStyle: fixture.process_list__style,
    processListStart: fixture.process_list__start,
  },
  argTypes: {
    ...width.argTypes,
    processListStyle: {
      name: 'Process List Style',
      control: {
        type: 'select',
        labels: { numbered: 'Numbered', timeline: 'Timeline' },
      },
      options: ['numbered', 'timeline'],
      table: { category: 'Appearance' },
    },
    processListStart: {
      name: 'Process List Start',
      description: 'Sets the first number in the numbered list.',
      control: { type: 'number', step: 1 },
      if: { arg: 'processListStyle', eq: 'numbered' },
      table: { category: 'Appearance' },
    },
  },
};

export const ProcessList = {};
