/**
 * @file Previews informative and decorative icons.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import { createContainerThemeControls } from '../../util/storybookContainerControls.js';
import schema from './icon.component.yml';
import docs from './icon.docs.js';
import icon from './icon.twig';

const themeControls = createContainerThemeControls({ componentName: 'Icon' });
const { icon__name, icon__title, icon__desc, icon__decorative, ...fixture } = {
  ...argsFromSchema(schema.props),
  icon__name: 'circle-info',
  icon__title: 'Information',
  icon__desc: 'Details that help you complete this step.',
};
const iconLabels = {
  'circle-info': 'Information',
  'arrow-right': 'Arrow Right',
  'triangle-exclamation': 'Warning',
  'star-solid': 'Star',
};
const visibleIfMeaningful = { arg: 'icon__decorative', truthy: false };
const content = { category: 'Content' };

export default {
  title: 'Components/Icon',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      name: 'Components/Icon: Meaningful',
      additionalSnapshots: [
        {
          name: 'Components/Icon: Decorative',
          args: { icon__name: 'arrow-right', icon__decorative: true },
        },
      ],
    },
  },
  render: renderTwig(
    withStorybookContainer(
      ({ icon__name, icon__title, icon__desc, icon__decorative }) =>
        icon({
          ...fixture,
          icon__name,
          icon__id: 'icon-example',
          icon__title,
          icon__desc,
          icon__decorative,
        }),
    ),
  ),
  args: {
    ...themeControls.args,
    icon__name,
    icon__title,
    icon__desc,
    icon__decorative,
  },
  argTypes: {
    ...themeControls.argTypes,
    icon__name: {
      name: 'Icon Name',
      control: { type: 'select', labels: iconLabels },
      options: Object.keys(iconLabels),
      table: { category: 'Appearance' },
    },
    icon__title: {
      name: 'Title',
      control: 'text',
      if: visibleIfMeaningful,
      table: content,
    },
    icon__desc: {
      name: 'Description',
      control: 'text',
      if: visibleIfMeaningful,
      table: content,
    },
    icon__decorative: {
      name: 'Decorative',
      description: 'Hides the icon from assistive technology.',
      control: 'boolean',
      table: { category: 'Behavior' },
    },
  },
};

export const Icon = {};
