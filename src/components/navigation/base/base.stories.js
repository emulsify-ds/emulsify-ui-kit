/**
 * @file Presents the Base Menu story with accessible names and disclosure options.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../../util/storybookContainer.js';
import { createContainerThemeControls } from '../../../util/storybookContainerControls.js';
import schema from './base.component.yml';
import docs from './base.docs.js';
import template from './base.twig';
import './menu-toggle/menu-toggle.js';

const theme = createContainerThemeControls({ componentName: 'Base Menu' });
const {
  base__label,
  base__toggle,
  base__toggle_label,
  base__disclosures,
  base__submenu_label,
  base__list_type,
  ...fixture
} = { ...argsFromSchema(schema.props), base__disclosures: true };
const items = fixture.base__items.map((item) =>
  item.id === 'accounts' ? { ...item, url: '/accounts' } : item,
);
const behavior = { category: 'Behavior' };

export default {
  title: 'Components/Navigation/Base',
  tags: ['autodocs'],
  parameters: { docs, percy: { name: 'Components/Navigation/Base: Menu' } },
  args: {
    ...theme.args,
    base__list_type,
    base__label,
    base__toggle,
    base__toggle_label,
    base__disclosures,
    base__submenu_label,
  },
  argTypes: {
    ...theme.argTypes,
    base__list_type: {
      name: 'List Type',
      control: { type: 'select', labels: { ul: 'Unordered', ol: 'Ordered' } },
      options: schema.props.properties.base__list_type.enum.filter(Boolean),
      table: { category: 'Content' },
    },
    base__label: { name: 'Navigation Label', control: 'text', table: behavior },
    base__toggle: {
      name: 'Collapse Menu',
      control: 'boolean',
      table: behavior,
    },
    base__toggle_label: {
      name: 'Menu Toggle Label',
      control: 'text',
      if: { arg: 'base__toggle', truthy: true },
      table: behavior,
    },
    base__disclosures: {
      name: 'Collapse Submenus',
      control: 'boolean',
      table: behavior,
    },
    base__submenu_label: {
      name: 'Submenu Toggle Label',
      description: 'Complete the name of the disclosure next to a parent link.',
      control: 'text',
      if: { arg: 'base__disclosures', truthy: true },
      table: behavior,
    },
  },
  render: renderTwig(
    withStorybookContainer(
      ({
        base__list_type,
        base__label,
        base__toggle,
        base__toggle_label,
        base__disclosures,
        base__submenu_label,
      }) =>
        template({
          ...fixture,
          base__items: items,
          base__list_type,
          base__label,
          base__toggle,
          base__toggle_label,
          base__disclosures,
          base__submenu_label,
        }),
    ),
  ),
};

export const Base = {};
