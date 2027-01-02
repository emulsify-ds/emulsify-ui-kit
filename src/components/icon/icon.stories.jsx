/** @file Preview the experimental React Icon with the kit's SVG artwork. */

import { argsFromSchema } from '../../util/argsFromSchema.js';
import schema from './icon.component.yml';
import { StorybookContainer } from '../../util/react/storybook.js';
import { Icon } from './icon.component.jsx';
import docs from './icon.docs.js';

const { icon__name, icon__title } = argsFromSchema(schema.props);

export default {
  title: 'Components/Icon',
  tags: ['autodocs', 'experimental'],
  parameters: { docs },
  render: (args, context) => (
    <StorybookContainer context={context}>
      <Icon {...args} />
    </StorybookContainer>
  ),
  args: { name: icon__name, title: icon__title },
};

export const React = {
  parameters: {
    docs: {
      description: {
        story:
          'This React version is experimental. Set a title for a meaningful icon or leave it empty for a decorative icon.',
      },
    },
  },
};
