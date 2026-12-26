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
const steps = [
  ...fixture.process_list__items,
  {
    heading: 'Meet your garden coordinator',
    content:
      '<p>Pick up your gate key and find your plot on the garden map.</p>',
    date: 'June 10',
    datetime: '2026-06-10',
  },
  {
    heading: 'Prepare the soil',
    content:
      '<p>Pull weeds and spread a layer of compost from the shared bin.</p>',
    date: 'June 13',
    datetime: '2026-06-13',
  },
  {
    heading: 'Plant your seedlings',
    content: '<p>Label each row and water the seedlings before you leave.</p>',
    date: 'June 20',
    datetime: '2026-06-20',
  },
  {
    heading: 'Join a work day',
    content:
      '<p>Help your neighbors clear the paths and repair the garden fence.</p>',
    date: 'July 18',
    datetime: '2026-07-18',
  },
  {
    heading: 'Close your plot for winter',
    content:
      '<p>Harvest the last vegetables, remove stakes and return your key.</p>',
    date: 'October 17',
    datetime: '2026-10-17',
  },
];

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
        {
          name: 'Components/Process List: Horizontal',
          args: { width: 'wide', processListLayout: 'horizontal' },
        },
        {
          name: 'Components/Process List: Alternating Timeline',
          args: {
            width: 'wide',
            processListStyle: 'timeline',
            processListAlternate: true,
            processListCount: 4,
          },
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
      processListLayout,
      processListAlternate,
      processListStart,
      processListCount,
    }) =>
      template({
        ...fixture,
        process_list__width: width,
        process_list__colorway: colorway,
        process_list__colorway__variation: colorwayVariation,
        process_list__show_background: true,
        process_list__id: 'community-garden-application',
        process_list__style: processListStyle,
        process_list__layout: processListLayout,
        process_list__alternate: processListAlternate,
        process_list__items: steps.slice(0, Math.max(2, processListCount)),
        process_list__start: Number.isInteger(processListStart)
          ? processListStart
          : fixture.process_list__start,
        ...(processListStyle === 'timeline' && {
          process_list__heading: 'Application timeline',
          process_list__text:
            '<p>Keep track of key dates for this year’s community garden application.</p>',
        }),
        ...(processListCount > 3 && {
          process_list__heading: 'Community garden season',
          process_list__text:
            '<p>Apply for a garden plot and care for it through the growing season.</p>',
        }),
      }),
    { context: storybookContainerContext },
  ),
  args: {
    ...width.args,
    processListStyle: fixture.process_list__style,
    processListLayout: fixture.process_list__layout,
    processListAlternate: fixture.process_list__alternate,
    processListStart: fixture.process_list__start,
    processListCount: 3,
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
    processListLayout: {
      name: 'Process List Layout',
      description:
        'Horizontal shows two to six steps side by side when they fit.',
      control: {
        type: 'select',
        labels: { vertical: 'Vertical', horizontal: 'Horizontal' },
      },
      options: ['vertical', 'horizontal'],
      table: { category: 'Appearance' },
    },
    processListAlternate: {
      name: 'Alternate Timeline Entries',
      description:
        'Alternate sides when the timeline stacks vertically in a wide container.',
      control: 'boolean',
      if: { arg: 'processListStyle', eq: 'timeline' },
      table: { category: 'Appearance' },
    },
    processListStart: {
      name: 'Process List Start',
      description: 'Sets the first number in the numbered list.',
      control: { type: 'number', step: 1 },
      if: { arg: 'processListStyle', eq: 'numbered' },
      table: { category: 'Appearance' },
    },
    processListCount: {
      name: 'Process List Count',
      control: { type: 'number', min: 2, max: steps.length, step: 1 },
      table: { category: 'Content' },
    },
  },
};

export const ProcessList = {};
