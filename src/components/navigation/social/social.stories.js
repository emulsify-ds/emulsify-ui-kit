/**
 * @file Presents Components/Navigation/Social examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';

import { argsFromSchema } from '../../../util/argsFromSchema.js';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../../util/storybookContainer.js';
import template from './social.twig';
import schema from './social.component.yml';
import docs from './social.docs.js';

const { social__items, social__label, ...fixture } = argsFromSchema(
  schema.props,
);

export default {
  title: 'Components/Navigation/Social',
  tags: ['autodocs'],
  parameters: { docs },
  render: renderTwig(
    withStorybookContainer(({ social__label, profileCount }) =>
      template({
        ...fixture,
        social__label,
        social__items: social__items.slice(0, profileCount),
      }),
    ),
    { context: storybookContainerContext },
  ),
  args: {
    profileCount: social__items.length,
    social__label,
  },
  argTypes: {
    profileCount: {
      name: 'Profile Count',
      control: { type: 'range', min: 1, max: social__items.length, step: 1 },
      table: { category: 'Content' },
    },
    social__label: {
      name: 'Navigation Label',
      control: 'text',
      table: { category: 'Behavior' },
    },
  },
};

export const Social = {};
