/**
 * @file Presents the Resource List component controls in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import schema from './resource-list.component.yml';
import docs from './resource-list.docs.js';
import template from './resource-list.twig';

const widthControls = createContainerWidthControls({
  componentName: 'Resource List',
  defaultWidth: schema.props.properties.resource_list__width.default,
});
const themeControls = createContainerThemeControls({
  componentName: 'Resource List',
});
const { resource_list__heading: heading, ...fixture } = argsFromSchema(
  schema.props,
);
const linksOnlyItems = [
  { title: 'Workshop schedule', url: '/workshops' },
  { title: 'Visitor information', url: '/visiting' },
];

export default {
  title: 'Components/Resource List',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        {
          name: 'Components/Resource List: Links Only',
          args: { showHeading: false, showItemDetails: false },
        },
        {
          name: 'Components/Resource List: Dark',
          args: { themeVariation: 'dark' },
        },
      ],
    },
  },
  render: renderTwig(
    ({ width, theme, themeVariation, showHeading, showItemDetails }) =>
      template({
        ...fixture,
        resource_list__width: width,
        resource_list__colorway: theme,
        resource_list__colorway__variation: themeVariation,
        resource_list__show_background: true,
        resource_list__heading: showHeading ? heading : null,
        resource_list__items: showItemDetails
          ? fixture.resource_list__items
          : linksOnlyItems,
        resource_list__id: showItemDetails
          ? 'community-reports'
          : 'visitor-links',
      }),
  ),
  args: {
    ...widthControls.args,
    ...themeControls.args,
    showHeading: true,
    showItemDetails: true,
  },
  argTypes: {
    ...widthControls.argTypes,
    ...themeControls.argTypes,
    showHeading: {
      name: 'Show Heading',
      control: 'boolean',
      table: { category: 'Content' },
    },
    showItemDetails: {
      name: 'Show Item Details',
      description:
        'Switches between resources with metadata and a simple list of links.',
      control: 'boolean',
      table: { category: 'Content' },
    },
  },
};

export const ResourceList = {};
