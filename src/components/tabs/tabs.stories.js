/**
 * @file Presents the Tabs component controls in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import container from '../../layout/container/container.twig';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { tabsBackgrounds } from '../../util/storybook-section-states.js';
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
        ...tabsBackgrounds,
      ],
    },
  },
  render: renderTwig(
    ({
      width,
      background,
      colorway,
      colorwayVariation,
      showHeading,
      withComponents,
      ...args
    }) => {
      const render = withComponents ? withComponentsTemplate : template;
      const gradient = background === 'gradient';
      const photo = background === 'photo';
      const inherit = gradient || photo;
      const tabs = render({
        ...fixture,
        ...args,
        tabs__active: Object.hasOwn(tabLabels, args.tabs__active)
          ? args.tabs__active
          : fixture.tabs__items[0].id,
        tabs__width: width,
        tabs__colorway: inherit ? null : colorway,
        tabs__colorway__variation: inherit ? null : colorwayVariation,
        tabs__show_background: !inherit,
        tabs__heading: showHeading ? heading : null,
      });
      if (!inherit) return tabs;

      // The preview owns the background and colorway. Tabs keeps its own width.
      return container({
        container__width: 'full',
        container__spacing: 'none',
        container__colorway: colorway,
        container__colorway__variation: colorwayVariation,
        container__show_background: true,
        container__gradient: gradient ? 'option-1' : 'none',
        container__attributes: photo
          ? {
              class: ['sb-tabs-photo'],
              'data-component-background-media': 'true',
            }
          : {},
        container__content: tabs,
      });
    },
    { context: storybookContainerContext },
  ),
  args: {
    ...widthControls.args,
    tabs__alignment,
    background: 'plain',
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
    background: {
      name: 'Tabs Background',
      control: {
        type: 'select',
        labels: { plain: 'Plain', gradient: 'Gradient', photo: 'Photo' },
      },
      options: ['plain', 'gradient', 'photo'],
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
