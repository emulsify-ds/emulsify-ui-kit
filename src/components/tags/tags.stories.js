/**
 * @file Previews topic tags with optional accents and tags with statuses.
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
  { title: 'Making', color: 'rebeccapurple', url: '/topics/making' },
];
const statusItems = [
  { title: 'Neutral', status: 'neutral' },
  { title: 'Information', status: 'info', url: '/status/information' },
  { title: 'Success', status: 'success' },
  { title: 'Warning', status: 'warning' },
  { title: 'Error', status: 'error' },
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
      ],
    },
  },
  render: renderTwig(
    withStorybookContainer(({ showColorAccents, showStatuses }) => {
      const topicItems = showColorAccents ? accentedItems : fixture.tags__items;
      return tagsTwig({
        ...fixture,
        tags__items: showStatuses ? statusItems : topicItems,
      });
    }),
  ),
  args: { ...themeControls.args, showColorAccents: false, showStatuses: false },
  argTypes: {
    ...themeControls.argTypes,
    showStatuses: {
      name: 'Show Statuses',
      control: 'boolean',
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
