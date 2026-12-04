/**
 * @file Presents the Grid component controls in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import schema from './grid.yml';
import docs from './grid.docs.js';
import template from './grid.twig';

const widthControls = createContainerWidthControls({
  componentName: 'Grid',
  defaultWidth: 'wide',
});
const themeControls = createContainerThemeControls({ componentName: 'Grid' });
const {
  grid__type,
  grid__columns,
  grid__column_focus,
  grid__alignment,
  grid__last_item_alignment,
  grid__spacing,
  ...fixture
} = argsFromSchema(schema.props);
const columnLabels = { 1: '1', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6' };
const alignmentLabels = { left: 'Left', center: 'Center', right: 'Right' };

export default {
  title: 'Layout/Grid',
  tags: ['autodocs'],
  parameters: {
    docs,
    layout: 'fullscreen',
    percy: {
      additionalSnapshots: [
        {
          name: 'Layout/Grid: Focus',
          args: {
            grid__type: 'focus',
            grid__column_focus: 2,
            grid__alignment: 'center',
          },
        },
      ],
    },
  },
  render: renderTwig(
    withStorybookContainer(
      ({
        grid__type: type,
        grid__columns: columns,
        grid__column_focus: focus,
        grid__alignment: alignment,
        grid__last_item_alignment: lastItemAlignment,
        grid__spacing: spacing,
      }) =>
        template({
          ...fixture,
          grid__type: type,
          grid__columns: type === 'focus' ? grid__columns : columns,
          grid__column_focus: focus,
          grid__alignment: alignment,
          grid__last_item_alignment: lastItemAlignment,
          grid__spacing: spacing,
        }),
    ),
  ),
  args: {
    ...widthControls.args,
    ...themeControls.args,
    grid__type,
    grid__columns,
    grid__column_focus: grid__column_focus ?? 2,
    grid__alignment,
    grid__last_item_alignment,
    grid__spacing,
  },
  argTypes: {
    ...widthControls.argTypes,
    ...themeControls.argTypes,
    grid__type: {
      name: 'Grid Type',
      control: { type: 'select', labels: { equal: 'Equal', focus: 'Focus' } },
      options: ['equal', 'focus'],
      table: { category: 'Appearance' },
    },
    grid__columns: {
      name: 'Grid Columns',
      control: { type: 'select', labels: columnLabels },
      options: [1, 2, 3, 4, 5, 6],
      if: { arg: 'grid__type', eq: 'equal' },
      table: { category: 'Appearance' },
    },
    grid__column_focus: {
      name: 'Focus Column',
      description: 'Selects the wider track in the three-column Focus layout.',
      control: { type: 'select', labels: columnLabels },
      options: [1, 2, 3],
      if: { arg: 'grid__type', eq: 'focus' },
      table: { category: 'Appearance' },
    },
    grid__alignment: {
      name: 'Grid Alignment',
      control: { type: 'select', labels: alignmentLabels },
      options: ['left', 'center', 'right'],
      table: { category: 'Appearance' },
    },
    grid__last_item_alignment: {
      name: 'Last Item Alignment',
      control: { type: 'select', labels: { none: 'None', ...alignmentLabels } },
      options: ['none', 'left', 'center', 'right'],
      table: { category: 'Appearance' },
    },
    grid__spacing: {
      name: 'Grid Spacing',
      control: {
        type: 'select',
        labels: {
          none: 'None',
          quarter: 'Quarter',
          half: 'Half',
          one: 'One',
          two: 'Two',
          three: 'Three',
          four: 'Four',
        },
      },
      options: ['none', 'quarter', 'half', 'one', 'two', 'three', 'four'],
      table: { category: 'Appearance' },
    },
  },
};

export const Grid = {};
