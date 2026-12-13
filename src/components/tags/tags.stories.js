/**
 * @file Previews topic and status tags and removable filters.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import { createContainerThemeControls } from '../../util/storybookContainerControls.js';
import schema from './tags.component.yml';
import docs from './tags.docs.js';
import './tags.js';
import tagsTwig from './tags.twig';

const themeControls = createContainerThemeControls({ componentName: 'Tags' });
const fixture = argsFromSchema(schema.props);
const accentedItems = [
  { title: 'Photography', color: 'primary', url: '/topics/photography' },
  { title: 'History', color: 'dark' },
  { title: 'Events', color: 'yellow', url: '/topics/events' },
  { title: 'Outdoors', color: 'green', url: '/topics/outdoors' },
  { title: 'Family', color: 'highlight', url: '/topics/family' },
  { title: 'Making', color: 'rebeccapurple', url: '/topics/making' },
];
const statusItems = [
  { title: 'Neutral', status: 'neutral' },
  { title: 'Information', status: 'info', url: '/status/information' },
  { title: 'Success', status: 'success' },
  { title: 'Warning', status: 'warning' },
  { title: 'Error', status: 'error' },
];
const removableItems = [
  { title: 'Health', url: '?topic=education', color: 'primary' },
  { title: 'Education', url: '?topic=health', color: 'green' },
];

export default {
  title: 'Components/Tags',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        {
          name: 'Components/Tags: Color Accents',
          args: { showColorAccents: true },
        },
        {
          name: 'Components/Tags: Statuses',
          args: { showStatuses: true },
        },
        {
          name: 'Components/Tags: Removable',
          args: {
            tagsStyle: 'removable',
            showColorAccents: false,
            showStatuses: false,
          },
        },
      ],
    },
  },
  render: renderTwig(
    withStorybookContainer(({ tagsStyle, showColorAccents, showStatuses }) => {
      const topicItems = showColorAccents ? accentedItems : fixture.tags__items;
      const filterItems = showColorAccents
        ? removableItems
        : removableItems.map(({ title, url }) => ({ title, url }));

      return tagsTwig({
        ...fixture,
        tags__style: tagsStyle,
        tags__items:
          tagsStyle === 'removable'
            ? filterItems
            : showStatuses
              ? statusItems
              : topicItems,
      });
    }),
  ),
  args: {
    ...themeControls.args,
    tagsStyle: fixture.tags__style,
    showColorAccents: false,
    showStatuses: false,
  },
  argTypes: {
    ...themeControls.argTypes,
    tagsStyle: {
      name: 'Tags Style',
      control: {
        type: 'select',
        labels: { default: 'Default', removable: 'Removable' },
      },
      options: ['default', 'removable'],
      table: { category: 'Appearance' },
    },
    showStatuses: {
      name: 'Show Statuses',
      control: 'boolean',
      if: { arg: 'tagsStyle', eq: 'default' },
      table: { category: 'Content' },
    },
    showColorAccents: {
      name: 'Show Color Accents',
      control: 'boolean',
      if: { arg: 'showStatuses', truthy: false },
      table: { category: 'Content' },
    },
  },
};

export const Tags = {};
