/**
 * @file Previews the logo in its default and site header styles.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import { createContainerThemeControls } from '../../util/storybookContainerControls.js';
import schema from './logo.component.yml';
import docs from './logo.docs.js';
import template from './logo.twig';

const themeControls = createContainerThemeControls({ componentName: 'Logo' });
const fixture = argsFromSchema(schema.props);
const styleLabels = { default: 'Default', header: 'Header' };

export default {
  title: 'Components/Logo',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        {
          name: 'Components/Logo: Linked',
          args: { logoStyle: 'header', linkToHome: true },
        },
      ],
    },
  },
  render: renderTwig(
    withStorybookContainer(({ logoStyle, linkToHome }) =>
      template({
        ...fixture,
        logo__width: 175,
        logo__height: 60,
        logo__alt: linkToHome ? 'Emulsify UI Kit home' : fixture.logo__alt,
        logo__url: linkToHome ? '/' : null,
        logo__modifiers: logoStyle === 'header' ? ['header'] : [],
      }),
    ),
  ),
  args: {
    ...themeControls.args,
    logoStyle: 'default',
    linkToHome: false,
  },
  argTypes: {
    ...themeControls.argTypes,
    logoStyle: {
      name: 'Logo Style',
      control: { type: 'select', labels: styleLabels },
      options: Object.keys(styleLabels),
      table: { category: 'Appearance' },
    },
    linkToHome: {
      name: 'Link to Home',
      control: 'boolean',
      table: { category: 'Content' },
    },
  },
};

export const Logo = {};
