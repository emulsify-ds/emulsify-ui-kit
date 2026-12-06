/**
 * @file Previews the list, toggle, and dropdown language navigation displays.
 */

import { renderTwig } from '@emulsify/core/storybook';
import '../../cta/cta.js';
import '../base/base.js';
import { argsFromSchema } from '../../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../../util/storybookContainer.js';
import { createContainerThemeControls } from '../../../util/storybookContainerControls.js';
import schema from './language.component.yml';
import docs from './language.docs.js';
import template from './language.twig';

const theme = createContainerThemeControls({ componentName: schema.name });
const { language__display, language__items, ...fixture } = argsFromSchema(
  schema.props,
);

export default {
  title: 'Components/Navigation/Language',
  tags: ['autodocs', 'experimental'],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        {
          name: 'Components/Navigation/Language: Toggle',
          args: { language__display: 'toggle' },
        },
        {
          name: 'Components/Navigation/Language: Dropdown',
          args: { language__display: 'dropdown' },
          waitForSelector:
            '.language__toggle[aria-expanded="false"]:not([hidden])',
        },
      ],
    },
  },
  render: renderTwig(
    withStorybookContainer(({ language__display: display }) =>
      template({
        ...fixture,
        language__display: display,
        language__items:
          display === 'toggle' ? language__items.slice(0, 2) : language__items,
      }),
    ),
  ),
  args: {
    ...theme.args,
    language__display,
  },
  argTypes: {
    ...theme.argTypes,
    language__display: {
      name: 'Language Navigation Display',
      options: ['list', 'toggle', 'dropdown'],
      control: {
        type: 'select',
        labels: { list: 'List', toggle: 'Toggle', dropdown: 'Dropdown' },
      },
      table: { category: 'Appearance' },
    },
  },
};

export const Language = {};
