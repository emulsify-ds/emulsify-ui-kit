/**
 * @file Presents the Aside component controls in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import schema from './aside.component.yml';
import docs from './aside.docs.js';
import template from './aside.twig';

const widthControls = createContainerWidthControls({
  componentName: 'Aside',
  defaultWidth: 'narrow',
});
const themeControls = createContainerThemeControls({ componentName: 'Aside' });
const {
  aside__element,
  aside__ctas_placement,
  aside__ctas: actions,
  aside__label: label,
  ...fixture
} = argsFromSchema(schema.props);
const embeddedItems = [
  { label: 'Opening hours', values: ['Monday to Friday', '9 a.m. to 5 p.m.'] },
  {
    label: 'Contact',
    values: [{ content: 'Ask about access', url: '/accessibility' }],
  },
];

export default {
  title: 'Components/Aside',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      name: 'Components/Aside: Default',
      additionalSnapshots: [
        {
          name: 'Components/Aside: Split Actions',
          args: { aside__ctas_placement: 'split', themeVariation: 'dark' },
        },
        {
          name: 'Components/Aside: Embedded',
          args: { aside__element: 'div', showLabel: false, showActions: false },
        },
      ],
    },
  },
  render: renderTwig(
    withStorybookContainer(
      ({ showLabel, showActions, aside__element, aside__ctas_placement }) =>
        template({
          ...fixture,
          aside__element,
          aside__ctas_placement,
          aside__label: showLabel ? label : null,
          aside__ctas: showActions ? actions : [],
          aside__items:
            aside__element === 'div' ? embeddedItems : fixture.aside__items,
        }),
    ),
  ),
  args: {
    ...widthControls.args,
    ...themeControls.args,
    aside__ctas_placement,
    showLabel: true,
    showActions: true,
    aside__element,
  },
  argTypes: {
    ...widthControls.argTypes,
    ...themeControls.argTypes,
    aside__ctas_placement: {
      name: 'Actions Placement',
      control: {
        type: 'select',
        labels: { bottom: 'Bottom', top: 'Top', split: 'Split' },
      },
      options: ['bottom', 'top', 'split'],
      if: { arg: 'showActions', truthy: true },
      table: { category: 'Appearance' },
    },
    showLabel: {
      name: 'Show Label',
      control: 'boolean',
      table: { category: 'Content' },
    },
    showActions: {
      name: 'Show Actions',
      control: 'boolean',
      table: { category: 'Content' },
    },
    aside__element: {
      name: 'Aside Element',
      description:
        'Use a complementary aside or show the embedded example inside a div.',
      control: { type: 'select', labels: { aside: 'Aside', div: 'Div' } },
      options: ['aside', 'div'],
      table: { category: 'Behavior' },
    },
  },
};

export const Aside = {};
