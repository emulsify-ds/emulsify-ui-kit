/**
 * @file Presents Status messages and optional dismissal controls.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../util/storybookContainer.js';
import { createContainerWidthControls } from '../../util/storybookContainerControls.js';
import schema from './status.component.yml';
import docs from './status.docs.js';
import template from './status.twig';
import './status.js';

const widthControls = createContainerWidthControls({ componentName: 'Status' });
const { status__dismissible, ...fixture } = argsFromSchema(schema.props);
const dismissibleMessages = {
  success: ['Your workshop reservation is confirmed.'],
  info: ['Bring your library card to check in.'],
};

export default {
  title: 'Components/Status',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      name: 'Components/Status: Status Examples',
      additionalSnapshots: [
        {
          name: 'Components/Status: Dismissible',
          args: { status__dismissible: true },
        },
      ],
    },
  },
  args: {
    ...widthControls.args,
    status__dismissible,
  },
  argTypes: {
    ...widthControls.argTypes,
    status__dismissible: {
      name: 'Dismissible',
      description: 'Preview dismiss buttons on two example messages.',
      control: 'boolean',
      table: { category: 'Behavior' },
    },
  },
  render: renderTwig(
    withStorybookContainer(({ status__dismissible: dismissible }) =>
      template({
        ...fixture,
        status__dismissible: dismissible,
        status__messages: dismissible
          ? dismissibleMessages
          : fixture.status__messages,
      }),
    ),
    { context: storybookContainerContext },
  ),
};

export const Status = {};
