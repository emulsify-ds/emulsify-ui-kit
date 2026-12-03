/**
 * @file Presents Components/Navigation/Breadcrumbs examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../../util/storybookContainer.js';
import { createContainerThemeControls } from '../../../util/storybookContainerControls.js';
import schema from './breadcrumbs.component.yml';
import docs from './breadcrumbs.docs.js';
import template from './breadcrumbs.twig';

const themeControls = createContainerThemeControls({
  componentName: 'Breadcrumbs',
});
const { breadcrumbs__items, breadcrumbs__label, ...fixture } = argsFromSchema(
  schema.props,
);

export default {
  title: 'Components/Navigation/Breadcrumbs',
  tags: ['autodocs'],
  parameters: { docs },
  render: renderTwig(
    withStorybookContainer(({ breadcrumbs__label, breadcrumbCount }) =>
      template({
        ...fixture,
        breadcrumbs__label,
        breadcrumbs__items: breadcrumbs__items.slice(-breadcrumbCount),
      }),
    ),
  ),
  args: {
    ...themeControls.args,
    breadcrumbCount: breadcrumbs__items.length,
    breadcrumbs__label,
  },
  argTypes: {
    ...themeControls.argTypes,
    breadcrumbCount: {
      name: 'Breadcrumb Count',
      control: {
        type: 'range',
        min: 1,
        max: breadcrumbs__items.length,
        step: 1,
      },
      table: { category: 'Content' },
    },
    breadcrumbs__label: {
      name: 'Navigation Label',
      control: 'text',
      table: { category: 'Behavior' },
    },
  },
};

export const Breadcrumbs = {};
