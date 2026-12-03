/**
 * @file Previews tags with optional accent colors.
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
      ],
    },
  },
  render: renderTwig(
    withStorybookContainer(({ showColorAccents }) =>
      tagsTwig({
        ...fixture,
        tags__items: showColorAccents ? accentedItems : fixture.tags__items,
      }),
    ),
  ),
  args: { ...themeControls.args, showColorAccents: false },
  argTypes: {
    ...themeControls.argTypes,
    showColorAccents: {
      name: 'Show Color Accents',
      control: 'boolean',
      table: { category: 'Content' },
    },
  },
};

export const Tags = {};
