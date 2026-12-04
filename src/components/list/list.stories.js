/**
 * @file Previews ordered, unordered, and marker-free lists.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import { createContainerThemeControls } from '../../util/storybookContainerControls.js';
import schema from './list.component.yml';
import docs from './list.docs.js';
import list from './list.twig';

const themeControls = createContainerThemeControls({ componentName: 'List' });
const { list__type, list__modifiers, list__items, ...fixture } = argsFromSchema(
  schema.props,
);
const styleLabels = { default: 'Default', plain: 'Plain', inline: 'Inline' };
const inlineItems = ['Overview', 'Details', 'Contact'];

export default {
  title: 'Components/List',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      name: 'Components/List: Unordered',
      additionalSnapshots: [
        { name: 'Components/List: Ordered', args: { list__type: 'ol' } },
        { name: 'Components/List: Inline', args: { listStyle: 'inline' } },
      ],
    },
  },
  render: renderTwig(
    withStorybookContainer(({ listStyle, list__type }) =>
      list({
        ...fixture,
        list__type,
        list__items: listStyle === 'inline' ? inlineItems : list__items,
        list__modifiers: listStyle === 'default' ? [] : [listStyle],
      }),
    ),
  ),
  args: {
    ...themeControls.args,
    listStyle: list__modifiers[0] ?? 'default',
    list__type,
  },
  argTypes: {
    ...themeControls.argTypes,
    listStyle: {
      name: 'List Style',
      control: { type: 'select', labels: styleLabels },
      options: Object.keys(styleLabels),
      table: { category: 'Appearance' },
    },
    list__type: {
      name: 'List Type',
      control: {
        type: 'select',
        labels: { ul: 'Unordered', ol: 'Ordered' },
      },
      options: ['ul', 'ol'],
      table: { category: 'Content' },
    },
  },
};

export const List = {};
