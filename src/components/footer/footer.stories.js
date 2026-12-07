/**
 * @file Presents both Footer layouts and optional link groups.
 */

import { renderTwig } from '@emulsify/core/storybook';

import { argsFromSchema } from '../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import schema from './footer.component.yml';
import docs from './footer.docs.js';
import template from './footer.twig';

const { properties } = schema.props;
const widthControls = createContainerWidthControls({
  componentName: 'Footer',
  defaultWidth: properties.footer__width.default,
});
const themeControls = createContainerThemeControls({ componentName: 'Footer' });
const fixture = argsFromSchema(schema.props);

export default {
  title: 'Components/Footer',
  tags: ['autodocs', 'experimental'],
  parameters: {
    docs,
    hasPageMain: true,
    percy: {
      additionalSnapshots: [
        {
          name: 'Components/Footer: Columns',
          args: { footer__layout: 'columns' },
        },
        {
          name: 'Components/Footer: Columns with Identifier',
          args: { footer__layout: 'columns', showIdentifier: true },
        },
      ],
    },
  },
  render: renderTwig(
    withStorybookContainer(
      ({
        width,
        theme,
        themeVariation,
        footer__layout,
        showSocial,
        showIdentifier,
      }) => `
        <main><h1 class="visually-hidden">Footer preview</h1></main>
        ${template({
          ...fixture,
          footer__layout,
          footer__width: width,
          footer__theme: theme,
          footer__theme__variation: themeVariation,
          footer__social_items: showSocial ? fixture.footer__social_items : [],
          footer__identifier_text: showIdentifier
            ? fixture.footer__identifier_text
            : null,
        })}
      `,
      { componentWidth: 'full', spacing: 'none', showBackground: false },
    ),
  ),
  args: {
    footer__layout: fixture.footer__layout,
    ...themeControls.args,
    ...widthControls.args,
    showSocial: true,
    showIdentifier: false,
  },
  argTypes: {
    footer__layout: {
      name: 'Footer Layout',
      options: ['row', 'columns'],
      control: {
        type: 'select',
        labels: { row: 'Row', columns: 'Columns' },
      },
      table: { category: 'Appearance' },
    },
    ...themeControls.argTypes,
    ...widthControls.argTypes,
    showSocial: {
      name: 'Show Social Links',
      control: 'boolean',
      table: { category: 'Content' },
    },
    showIdentifier: {
      name: 'Show Identifier',
      control: 'boolean',
      table: { category: 'Content' },
    },
  },
};

export const Footer = {};
