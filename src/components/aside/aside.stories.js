/**
 * @file Presents Components/Aside examples in Storybook.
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

const width = createContainerWidthControls();
const theme = createContainerThemeControls();

export default {
  title: 'Components/Aside',
  tags: ['autodocs'],
  parameters: { docs },
  render: renderTwig(withStorybookContainer(template)),
  args: {
    ...argsFromSchema(schema.props),
    ...width.args,
    ...theme.args,
    width: 'narrow',
  },
  argTypes: {
    ...width.argTypes,
    ...theme.argTypes,
  },
};

export const Default = {};

export const SplitActions = {
  args: { aside__ctas_placement: 'split', themeVariation: 'dark' },
};

export const Embedded = {
  args: {
    aside__element: 'div',
    aside__label: null,
    aside__ctas: [],
    aside__items: [
      {
        label: 'Opening hours',
        values: ['Monday to Friday', '9 a.m. to 5 p.m.'],
      },
      {
        label: 'Contact',
        values: [{ content: 'Ask about access', url: '/accessibility' }],
      },
    ],
  },
};
