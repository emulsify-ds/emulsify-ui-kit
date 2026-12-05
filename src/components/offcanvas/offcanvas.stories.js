/**
 * @file Presents Offcanvas pane and modal displays in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import schema from './offcanvas.component.yml';
import docs from './offcanvas.docs.js';
import template from './offcanvas.twig';
import './offcanvas.js';

const widthControls = createContainerWidthControls({
  componentName: 'Offcanvas',
  widthArg: 'offcanvas__width',
  defaultWidth: 'narrow',
  condition: { arg: 'offcanvas__type', eq: 'modal' },
});
const themeControls = createContainerThemeControls({
  componentName: 'Offcanvas',
});
const { properties } = schema.props;
const {
  offcanvas__type,
  offcanvas__direction,
  offcanvas__show_heading,
  ...fixture
} = argsFromSchema(schema.props);
const modalFixture = {
  offcanvas__id: 'registration-details',
  offcanvas__heading: 'Registration details',
  offcanvas__trigger__text: 'View registration details',
  offcanvas__content:
    '<p>Registration closes the day before the workshop.</p><p><a href="/registration">Review the registration form</a></p>',
  offcanvas__suffix: '<p>Check your email after registering.</p>',
};
const appearance = { category: 'Appearance' };

export default {
  title: 'Components/Offcanvas',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        {
          name: 'Components/Offcanvas: Modal',
          args: { offcanvas__type: 'modal' },
        },
      ],
    },
  },
  args: {
    ...widthControls.args,
    ...themeControls.args,
    offcanvas__type,
    offcanvas__direction,
    offcanvas__show_heading,
  },
  argTypes: {
    ...widthControls.argTypes,
    ...themeControls.argTypes,
    offcanvas__type: {
      name: 'Offcanvas Type',
      control: { type: 'select', labels: { pane: 'Pane', modal: 'Modal' } },
      options: properties.offcanvas__type.enum.filter(Boolean),
      table: appearance,
    },
    offcanvas__direction: {
      name: 'Offcanvas Direction',
      control: {
        type: 'select',
        labels: { top: 'Top', right: 'Right', bottom: 'Bottom', left: 'Left' },
      },
      options: properties.offcanvas__direction.enum.filter(Boolean),
      if: { arg: 'offcanvas__type', eq: 'pane' },
      table: appearance,
    },
    offcanvas__show_heading: {
      name: 'Show Heading',
      control: 'boolean',
      table: { category: 'Content' },
    },
  },
  render: renderTwig(
    withStorybookContainer(
      ({
        offcanvas__type: type,
        offcanvas__direction: direction,
        offcanvas__width: width,
        offcanvas__show_heading: showHeading,
      }) =>
        template({
          ...fixture,
          offcanvas__id: 'workshop-details',
          ...(type === 'modal' ? modalFixture : {}),
          offcanvas__type: type,
          offcanvas__direction: direction,
          offcanvas__width: width,
          offcanvas__show_heading: showHeading,
        }),
    ),
  ),
};

export const Offcanvas = {};
