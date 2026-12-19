/**
 * @file Presents the Stats Group component controls in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { storybookContainerContext } from '../../util/storybookContainer.js';
import { loadStorybookIcons } from '../../util/storybookIcons.js';
import {
  createContainerWidthControls,
  gradientControl,
} from '../../util/storybookContainerControls.js';
import schema from './stats-group.component.yml';
import docs from './stats-group.docs.js';
import template from './stats-group.twig';

const widthControls = createContainerWidthControls({
  componentName: 'Stats Group',
  defaultWidth: schema.props.properties.stats_group__width.default,
});
const {
  stats_group__gradient,
  stats_group__grid_columns,
  stats_group__alignment,
  stats_group__animate,
  ...fixture
} = argsFromSchema(schema.props);
const exampleTrends = [
  { direction: 'up', text: 'Up 12% from 2025', status: 'success' },
  { direction: 'down', text: 'Down 4 events from 2025', status: 'error' },
  { direction: 'flat', text: 'Unchanged from 2025' },
];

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
          args: { width: 'wide' },
          globals: { colorwayVariation: 'dark' },
        },
        {
          name: 'Components/Stats Group: Trends',
          args: { statsGroupTrends: true, width: 'wide' },
        },
      ],
    },
  },
  render: renderTwig(
    ({ width, colorway, colorwayVariation, statsGroupTrends, ...args }) =>
      template({
        ...fixture,
        ...args,
        stats_group__items: statsGroupTrends
          ? fixture.stats_group__items.map((item, index) => ({
              ...item,
              trend: exampleTrends[index],
            }))
          : fixture.stats_group__items,
        stats_group__width: width,
        stats_group__colorway: colorway,
        stats_group__colorway__variation: colorwayVariation,
        stats_group__show_background: true,
      }),
    { context: storybookContainerContext },
  ),
  args: {
    ...widthControls.args,
    stats_group__gradient,
    stats_group__grid_columns,
    stats_group__alignment,
    statsGroupTrends: false,
    stats_group__animate,
  },
  argTypes: {
    ...widthControls.argTypes,
    stats_group__gradient: gradientControl,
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
    statsGroupTrends: {
      name: 'Stats Group Trends',
      control: 'boolean',
      table: { category: 'Content' },
    },
    stats_group__animate: {
      name: 'Animate Numbers',
      control: 'boolean',
      table: { category: 'Behavior' },
    },
  },
};

export const StatsGroup = {
  loaders: [
    ({ args }) =>
      args.statsGroupTrends
        ? loadStorybookIcons(['trending-up', 'trending-down', 'trending-flat'])
        : {},
  ],
};
