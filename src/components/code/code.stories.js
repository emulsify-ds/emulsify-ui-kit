/**
 * @file Presents Components/Code examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';

import { argsFromSchema } from '../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import schema from './code.component.yml';
import docs from './code.docs.js';
import template from './code.twig';

const width = createContainerWidthControls({ componentName: 'Code' });
const theme = createContainerThemeControls({ componentName: 'Code' });
const { code__content, ...fixture } = argsFromSchema(schema.props);

export default {
  title: 'Components/Code',
  tags: ['autodocs'],
  render: renderTwig(
    withStorybookContainer(({ code__content }) =>
      template({ ...fixture, code__content }),
    ),
  ),
  parameters: { docs },
  argTypes: {
    ...width.argTypes,
    ...theme.argTypes,
    code__content: {
      name: 'Source Text',
      control: 'text',
      table: { category: 'Content' },
    },
  },
  args: { ...width.args, ...theme.args, code__content },
};

export const Code = {};
