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
import { loadStorybookIcons } from '../../util/storybookIcons.js';
import schema from './code.component.yml';
import docs from './code.docs.js';
import template from './code.twig';
import './code.js';

const width = createContainerWidthControls({ componentName: 'Code' });
const theme = createContainerThemeControls({ componentName: 'Code' });
const { code__content, code__show_copy_button, code__max_lines, ...fixture } =
  argsFromSchema(schema.props);

function loadCodeIcons() {
  return loadStorybookIcons(['copy', 'check']);
}

export default {
  title: 'Components/Code',
  tags: ['autodocs'],
  loaders: [loadCodeIcons],
  render: renderTwig(
    withStorybookContainer(
      ({ code__content, code__show_copy_button, code__max_lines }) =>
        template({
          ...fixture,
          code__content,
          code__show_copy_button,
          code__max_lines,
        }),
    ),
  ),
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        {
          name: 'Components/Code: Without Copy',
          args: { code__show_copy_button: false },
        },
        { name: 'Components/Code: Height Limit', args: { code__max_lines: 3 } },
      ],
    },
  },
  argTypes: {
    ...width.argTypes,
    ...theme.argTypes,
    code__content: {
      name: 'Source Text',
      control: 'text',
      table: { category: 'Content' },
    },
    code__show_copy_button: {
      name: 'Show Copy Button',
      control: 'boolean',
      table: { category: 'Behavior' },
    },
    code__max_lines: {
      name: 'Code Max Lines',
      description: 'Leave empty to show the full snippet.',
      control: { type: 'number', min: 1, step: 1 },
      table: { category: 'Behavior' },
    },
  },
  args: {
    ...width.args,
    ...theme.args,
    code__content,
    code__show_copy_button,
    code__max_lines,
  },
};

export const Code = {};
