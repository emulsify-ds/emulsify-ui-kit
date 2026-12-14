/**
 * @file Presents the Link Group component controls in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import schema from './link-group.component.yml';
import docs from './link-group.docs.js';
import template from './link-group.twig';

const widthControls = createContainerWidthControls({
  componentName: 'Link Group',
  defaultWidth: schema.props.properties.link_group__width.default,
});
const themeControls = createContainerThemeControls({
  componentName: 'Link Group',
});
const { link_group__display, link_group__alignment, ...fixture } =
  argsFromSchema(schema.props);

export default {
  title: 'Components/Link Group',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        {
          name: 'Components/Link Group: Boxes',
          args: { link_group__display: 'boxes', width: 'wide' },
        },
      ],
    },
  },
  render: renderTwig(({ width, theme, themeVariation, ...args }) =>
    template({
      ...fixture,
      ...args,
      link_group__width: width,
      link_group__colorway: theme,
      link_group__colorway__variation: themeVariation,
      link_group__show_background: true,
      link_group__nav_label:
        args.link_group__display === 'boxes'
          ? 'Library resources'
          : fixture.link_group__nav_label,
    }),
  ),
  args: {
    ...widthControls.args,
    ...themeControls.args,
    link_group__display,
    link_group__alignment,
  },
  argTypes: {
    ...widthControls.argTypes,
    ...themeControls.argTypes,
    link_group__display: {
      name: 'Link Group Display',
      control: {
        type: 'select',
        labels: { button: 'Buttons', boxes: 'Boxes' },
      },
      options: ['button', 'boxes'],
      table: { category: 'Appearance' },
    },
    link_group__alignment: {
      name: 'Link Group Alignment',
      control: {
        type: 'select',
        labels: { left: 'Left', center: 'Center', right: 'Right' },
      },
      options: ['left', 'center', 'right'],
      table: { category: 'Appearance' },
    },
  },
};

export const LinkGroup = {};
