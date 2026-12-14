/**
 * @file Presents the Tabs component controls in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import './tabs.js';
import schema from './tabs.component.yml';
import docs from './tabs.docs.js';
import template from './tabs.twig';

const widthControls = createContainerWidthControls({
  componentName: 'Tabs',
  defaultWidth: schema.props.properties.tabs__width.default,
});
const themeControls = createContainerThemeControls({ componentName: 'Tabs' });
const {
  tabs__alignment,
  tabs__heading: heading,
  ...fixture
} = argsFromSchema(schema.props);
const tabLabels = {
  hours: 'Opening Hours',
  services: 'Services',
  access: 'Building Access',
};

export default {
  title: 'Components/Tabs',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        {
          name: 'Components/Tabs: Narrow',
          args: { width: 'narrow', showHeading: false, tabs__active: 'access' },
        },
      ],
    },
  },
  render: renderTwig(({ width, theme, themeVariation, showHeading, ...args }) =>
    template({
      ...fixture,
      ...args,
      tabs__width: width,
      tabs__colorway: theme,
      tabs__colorway__variation: themeVariation,
      tabs__show_background: true,
      tabs__heading: showHeading ? heading : null,
    }),
  ),
  args: {
    ...widthControls.args,
    ...themeControls.args,
    tabs__alignment,
    showHeading: true,
    tabs__active: fixture.tabs__items[0].id,
  },
  argTypes: {
    ...widthControls.argTypes,
    ...themeControls.argTypes,
    tabs__alignment: {
      name: 'Tabs Alignment',
      control: {
        type: 'select',
        labels: { left: 'Left', center: 'Center', right: 'Right' },
      },
      options: ['left', 'center', 'right'],
      table: { category: 'Appearance' },
    },
    showHeading: {
      name: 'Show Heading',
      control: 'boolean',
      table: { category: 'Content' },
    },
    tabs__active: {
      name: 'Active Tab',
      control: { type: 'select', labels: tabLabels },
      options: fixture.tabs__items.map(({ id }) => id),
      table: { category: 'Behavior' },
    },
  },
};

export const Tabs = {};
