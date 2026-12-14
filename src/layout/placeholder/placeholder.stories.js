/**
 * @file Presents Layout/Placeholder examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../util/storybookContainer.js';
import { createContainerWidthControls } from '../../util/storybookContainerControls.js';
import docs from './placeholder.docs.js';
import template from './placeholder.twig';
import schema from './placeholder.yml';

const width = createContainerWidthControls({ componentName: 'Placeholder' });
const { placeholder__text, ...fixture } = argsFromSchema(schema.props);

export default {
  title: 'Layout/Placeholder',
  tags: ['autodocs'],
  parameters: { docs },
  args: { ...width.args, placeholder__text },
  argTypes: {
    ...width.argTypes,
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
    { context: storybookContainerContext },
  ),
};

export const Placeholder = {};
