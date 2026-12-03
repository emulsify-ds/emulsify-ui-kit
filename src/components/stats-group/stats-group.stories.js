/**
 * @file Presents the Stats Group component controls in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import schema from './stats-group.component.yml';
import docs from './stats-group.docs.js';
import template from './stats-group.twig';

const widthControls = createContainerWidthControls({
  componentName: 'Stats Group',
  defaultWidth: schema.props.properties.stats_group__width.default,
});
const themeControls = createContainerThemeControls({
  componentName: 'Stats Group',
});
const {
  stats_group__grid_columns,
  stats_group__alignment,
  stats_group__animate,
  ...fixture
} = argsFromSchema(schema.props);

export default {
  title: 'Components/Stats Group',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      args: { width: 'wide' },
      additionalSnapshots: [
        {
          name: 'Components/Stats Group: Dark',
          args: { themeVariation: 'dark', width: 'wide' },
        },
      ],
    },
  },
  render: renderTwig(({ width, theme, themeVariation, ...args }) =>
    template({
      ...fixture,
      ...args,
      stats_group__width: width,
      stats_group__theme: theme,
      stats_group__theme__variation: themeVariation,
      stats_group__bg_color: true,
    }),
  ),
  args: {
    ...widthControls.args,
    ...themeControls.args,
    stats_group__grid_columns,
    stats_group__alignment,
    stats_group__animate,
  },
  argTypes: {
    ...widthControls.argTypes,
    ...themeControls.argTypes,
    stats_group__grid_columns: {
      name: 'Stats Group Columns',
      control: {
        type: 'select',
        labels: { 1: '1', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6' },
      },
      options: [1, 2, 3, 4, 5, 6],
      table: { category: 'Appearance' },
    },
    stats_group__alignment: {
      name: 'Stats Group Alignment',
      control: {
        type: 'select',
        labels: { left: 'Left', center: 'Center', right: 'Right' },
      },
      options: ['left', 'center', 'right'],
      table: { category: 'Appearance' },
    },
    stats_group__animate: {
      name: 'Animate Numbers',
      control: 'boolean',
      table: { category: 'Behavior' },
    },
  },
};

export const StatsGroup = {};
