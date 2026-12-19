/**
 * @file Presents the Tabs component controls in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { storybookContainerContext } from '../../util/storybookContainer.js';
import { createContainerWidthControls } from '../../util/storybookContainerControls.js';
import './tabs.js';
import '../cta/cta.js';
import '../accordion/accordion.js';
import withComponentsTemplate from './examples/_tabs-with-components.twig';
import schema from './tabs.component.yml';
import docs from './tabs.docs.js';
import template from './tabs.twig';

const widthControls = createContainerWidthControls({
  componentName: 'Tabs',
  defaultWidth: schema.props.properties.tabs__width.default,
});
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
        {
          name: 'Components/Tabs: With components',
          args: { withComponents: true },
        },
      ],
    },
  },
  render: renderTwig(
    ({
      width,
      colorway,
      colorwayVariation,
      showHeading,
      withComponents,
      ...args
    }) => {
      const render = withComponents ? withComponentsTemplate : template;
      return render({
        ...fixture,
        ...args,
        tabs__active: Object.hasOwn(tabLabels, args.tabs__active)
          ? args.tabs__active
          : fixture.tabs__items[0].id,
        tabs__width: width,
        tabs__colorway: colorway,
        tabs__colorway__variation: colorwayVariation,
        tabs__show_background: true,
        tabs__heading: showHeading ? heading : null,
      });
    },
    { context: storybookContainerContext },
  ),
  args: {
    ...widthControls.args,
    tabs__alignment,
    showHeading: true,
    withComponents: false,
    tabs__active: fixture.tabs__items[0].id,
  },
  argTypes: {
    ...widthControls.argTypes,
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
    withComponents: {
      name: 'With Components',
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
