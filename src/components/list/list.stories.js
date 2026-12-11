/**
 * @file Previews ordered, unordered, and marker-free lists, including icons.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import { createContainerThemeControls } from '../../util/storybookContainerControls.js';
import { loadStorybookIcons } from '../../util/storybookIcons.js';
import schema from './list.component.yml';
import docs from './list.docs.js';
import list from './list.twig';

const themeControls = createContainerThemeControls({ componentName: 'List' });
const {
  list__type,
  list__modifiers,
  list__items,
  list__icon,
  list__icon_status,
  ...fixture
} = argsFromSchema(schema.props);
const styleLabels = { default: 'Default', plain: 'Plain', inline: 'Inline' };
const iconLabels = {
  none: 'None',
  check: 'Check',
  'arrow-right': 'Arrow Right',
  'circle-info': 'Information',
};
const statusLabels = {
  neutral: 'Neutral',
  info: 'Information',
  success: 'Success',
  warning: 'Warning',
  error: 'Error',
};
const inlineItems = ['Overview', 'Details', 'Contact'];
const iconItems = [
  'A museum guide leads each gallery tour.',
  {
    icon: 'circle-info',
    icon_label: 'Visitor tip',
    content: 'Bring a charged phone for optional audio descriptions.',
  },
  {
    icon: 'clock',
    icon_label: 'Allow extra time',
    content: 'You can browse the archives at your own pace after the tour.',
  },
];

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
        {
          name: 'Components/List: Icons',
          args: { list__icon: 'check', list__icon_status: 'success' },
        },
      ],
    },
  },
  render: renderTwig(
    withStorybookContainer(
      ({ listStyle, list__type, list__icon, list__icon_status }) => {
        const showIcons = list__type === 'ul' && list__icon !== 'none';

        return list({
          ...fixture,
          list__type,
          list__icon: showIcons ? list__icon : null,
          list__icon_status,
          list__items: showIcons
            ? iconItems
            : listStyle === 'inline'
              ? inlineItems
              : list__items,
          list__modifiers: listStyle === 'default' ? [] : [listStyle],
        });
      },
    ),
  ),
  args: {
    ...themeControls.args,
    listStyle: list__modifiers[0] ?? 'default',
    list__icon: list__icon ?? 'none',
    list__icon_status,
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
    list__icon: {
      name: 'List Icon',
      control: { type: 'select', labels: iconLabels },
      options: Object.keys(iconLabels),
      if: { arg: 'list__type', eq: 'ul' },
      table: { category: 'Appearance' },
    },
    list__icon_status: {
      name: 'List Icon Status',
      control: { type: 'select', labels: statusLabels },
      options: Object.keys(statusLabels),
      if: { arg: 'list__icon', neq: 'none' },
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

export const List = {
  loaders: [
    () => loadStorybookIcons(['arrow-right', 'check', 'circle-info', 'clock']),
  ],
};
