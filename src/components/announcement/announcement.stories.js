/**
 * @file Presents Announcement content, appearance, and dismissal controls.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import schema from './announcement.component.yml';
import docs from './announcement.docs.js';
import template from './announcement.twig';
import './announcement.js';

const { properties } = schema.props;
const widthControls = createContainerWidthControls({
  componentName: 'Announcement',
  defaultWidth: properties.announcement__width.default,
});
const themeControls = createContainerThemeControls({
  componentName: 'Announcement',
});
const {
  announcement__heading,
  announcement__content,
  announcement__variant,
  announcement__show_icon,
  announcement__icon,
  announcement__dismiss_label,
  announcement__ctas: actions,
  ...fixture
} = argsFromSchema(schema.props);
const appearance = { category: 'Appearance' };
const content = { category: 'Content' };
const behavior = { category: 'Behavior' };
const iconLabels = {
  'circle-info': 'Info',
  'triangle-exclamation': 'Warning',
  'star-solid': 'Star',
};

export default {
  title: 'Components/Announcement',
  tags: ['autodocs'],
  parameters: { docs },
  render: renderTwig(
    ({
      width,
      theme,
      themeVariation,
      showPrimaryCta,
      showSecondaryCta,
      ...args
    }) =>
      template({
        ...fixture,
        ...args,
        announcement__width: width,
        announcement__theme: theme,
        announcement__theme__variation: themeVariation,
        announcement__ctas: showPrimaryCta
          ? actions.slice(0, showSecondaryCta ? 2 : 1)
          : [],
      }),
  ),
  args: {
    ...widthControls.args,
    ...themeControls.args,
    theme: 'pilot-light',
    announcement__variant,
    announcement__show_icon,
    announcement__icon,
    announcement__heading,
    announcement__content,
    showPrimaryCta: true,
    showSecondaryCta: false,
    announcement__dismissible: true,
    announcement__dismiss_label,
  },
  argTypes: {
    ...widthControls.argTypes,
    ...themeControls.argTypes,
    announcement__variant: {
      name: 'Announcement Surface',
      control: { type: 'select', labels: { default: 'Default', tint: 'Tint' } },
      options: properties.announcement__variant.enum.filter(Boolean),
      table: appearance,
    },
    announcement__show_icon: {
      name: 'Show Icon',
      control: 'boolean',
      table: appearance,
    },
    announcement__icon: {
      name: 'Icon',
      control: { type: 'select', labels: iconLabels },
      options: Object.keys(iconLabels),
      if: { arg: 'announcement__show_icon', truthy: true },
      table: appearance,
    },
    announcement__heading: {
      name: 'Heading',
      control: 'text',
      table: content,
    },
    announcement__content: {
      name: 'Message',
      control: 'text',
      table: content,
    },
    showPrimaryCta: {
      name: 'Show Primary CTA',
      control: 'boolean',
      table: content,
    },
    showSecondaryCta: {
      name: 'Show Secondary CTA',
      control: 'boolean',
      if: { arg: 'showPrimaryCta', truthy: true },
      table: content,
    },
    announcement__dismissible: {
      name: 'Dismissible',
      control: 'boolean',
      table: behavior,
    },
    announcement__dismiss_label: {
      name: 'Dismiss Label',
      control: 'text',
      if: { arg: 'announcement__dismissible', truthy: true },
      table: behavior,
    },
  },
};

export const Announcement = {};
