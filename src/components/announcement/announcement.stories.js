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
  announcement__type,
  announcement__dismiss_label,
  announcement__remember_dismissal,
  announcement__ctas: actions,
  ...fixture
} = argsFromSchema(schema.props);
const appearance = { category: 'Appearance' };
const content = { category: 'Content' };
const behavior = { category: 'Behavior' };
const canDismiss = { arg: 'announcement__type', neq: 'emergency' };

export default {
  title: 'Components/Announcement',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        {
          name: 'Components/Announcement: Important',
          args: { announcement__type: 'important' },
        },
        {
          name: 'Components/Announcement: Emergency',
          args: {
            announcement__type: 'emergency',
            announcement__heading: 'Leave the library now',
            announcement__content:
              'Use the nearest marked exit and follow instructions from staff.',
            showPrimaryCta: false,
          },
        },
      ],
    },
  },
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
        announcement__colorway: theme,
        announcement__colorway__variation: themeVariation,
        announcement__id:
          args.announcement__remember_dismissal === 'none'
            ? fixture.announcement__id
            : 'storybook-announcement',
        announcement__ctas: showPrimaryCta
          ? actions.slice(0, showSecondaryCta ? 2 : 1)
          : [],
      }),
  ),
  args: {
    ...widthControls.args,
    ...themeControls.args,
    theme: themeControls.argTypes.theme.options.includes('pilot-light')
      ? 'pilot-light'
      : themeControls.args.theme,
    announcement__type,
    announcement__heading,
    announcement__content,
    showPrimaryCta: true,
    showSecondaryCta: false,
    announcement__dismissible: true,
    announcement__dismiss_label,
    announcement__remember_dismissal,
  },
  argTypes: {
    ...widthControls.argTypes,
    ...themeControls.argTypes,
    announcement__type: {
      name: 'Announcement Type',
      control: {
        type: 'select',
        labels: {
          normal: 'Normal',
          important: 'Important',
          emergency: 'Emergency',
        },
      },
      options: properties.announcement__type.enum.filter(Boolean),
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
      if: canDismiss,
      table: behavior,
    },
    announcement__dismiss_label: {
      name: 'Dismiss Label',
      control: 'text',
      if: canDismiss,
      table: behavior,
    },
    announcement__remember_dismissal: {
      name: 'Announcement Remember Dismissal',
      control: {
        type: 'select',
        labels: { none: 'None', session: 'Session', local: 'Across Visits' },
      },
      options: properties.announcement__remember_dismissal.enum.filter(Boolean),
      if: canDismiss,
      table: behavior,
    },
  },
};

export const Announcement = {};
