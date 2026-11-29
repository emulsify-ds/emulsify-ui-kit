/**
 * @file Presents Components/Resource List examples in Storybook.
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

const width = createContainerWidthControls();
const theme = createContainerThemeControls();

export default {
  title: 'Components/Resource List',
  tags: ['autodocs'],
  parameters: { docs },
  render: renderTwig(({ themeVariation, ...args }) =>
    template({ ...args, resource_list__theme__variation: themeVariation }),
  ),
  args: {
    ...argsFromSchema(schema.props),
    resource_list__width: width.args.width,
    resource_list__theme: theme.args.theme,
    themeVariation: theme.args.themeVariation,
    resource_list__bg_color: true,
    resource_list__id: 'community-reports',
  },
  argTypes: {
    resource_list__width: width.argTypes.width,
    resource_list__theme: theme.argTypes.theme,
    themeVariation: theme.argTypes.themeVariation,
  },
};

export const ResourceList = {};

export const LinksOnly = {
  args: {
    resource_list__heading: null,
    resource_list__id: 'visitor-links',
    resource_list__items: [
      { title: 'Workshop schedule', url: '/workshops' },
      { title: 'Visitor information', url: '/visiting' },
    ],
  },
};

export const Dark = {
  args: {
    themeVariation: 'dark',
    resource_list__id: 'community-reports-dark',
  },
};
