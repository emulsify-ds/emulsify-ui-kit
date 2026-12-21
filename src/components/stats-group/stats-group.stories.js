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
import './stats-group.js';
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
  stats_group__numerals,
  ...fixture
} = argsFromSchema(schema.props);
const formattedMetrics = [
  { metric: '$3.5M', description: 'Funds raised' },
  { metric: '12,480+', description: 'Community events' },
  { metric: '−4.2%', description: 'Change in wait time' },
];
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
    ({
      width,
      colorway,
      colorwayVariation,
      statsGroupTrends,
      statsGroupFormattedMetrics,
      ...args
    }) =>
      template({
        ...fixture,
        ...args,
        stats_group__items: (statsGroupFormattedMetrics
          ? formattedMetrics
          : fixture.stats_group__items
        ).map((item, index) => ({
          ...item,
          ...(statsGroupTrends && { trend: exampleTrends[index] }),
        })),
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
    statsGroupFormattedMetrics: false,
    stats_group__numerals,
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
    statsGroupFormattedMetrics: {
      name: 'Stats Group Formatted Metrics',
      control: 'boolean',
      table: { category: 'Content' },
    },
    stats_group__numerals: {
      name: 'Stats Group Numerals',
      control: {
        type: 'select',
        labels: { static: 'Static', rolling: 'Rolling' },
      },
      options: ['static', 'rolling'],
      table: { category: 'Behavior' },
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
    async ({ args }) => {
      // Keep the preview's font swap from shifting centered currency and signs.
      if (args.statsGroupFormattedMetrics && document.fonts) {
        const type = getComputedStyle(document.documentElement);
        const family = type.getPropertyValue('--ff-heading').trim();
        if (family) await document.fonts.load('bold 1em ' + family);
      }
      return {};
    },
    ({ args }) =>
      args.statsGroupTrends
        ? loadStorybookIcons(['trending-up', 'trending-down', 'trending-flat'])
        : {},
  ],
};
