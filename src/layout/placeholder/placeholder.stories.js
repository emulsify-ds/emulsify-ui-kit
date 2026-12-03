/**
 * @file Presents Layout/Placeholder examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import docs from './placeholder.docs.js';
import template from './placeholder.twig';
import schema from './placeholder.yml';

const width = createContainerWidthControls({ componentName: 'Placeholder' });
const theme = createContainerThemeControls({ componentName: 'Placeholder' });
const { placeholder__text, ...fixture } = argsFromSchema(schema.props);

export default {
  title: 'Layout/Placeholder',
  tags: ['autodocs'],
  parameters: { docs },
  args: { ...width.args, ...theme.args, placeholder__text },
  argTypes: {
    ...width.argTypes,
    ...theme.argTypes,
    placeholder__text: {
      name: 'Placeholder Text',
      control: 'text',
      table: { category: 'Content' },
    },
  },
  render: renderTwig(
    withStorybookContainer(({ placeholder__text }) =>
      template({ ...fixture, placeholder__text }),
    ),
  ),
};

export const Placeholder = {};
