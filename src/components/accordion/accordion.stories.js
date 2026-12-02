/**
 * @file Presents the Accordion story and its section and disclosure controls.
 */

import { renderTwig } from '@emulsify/core/storybook';

import { argsFromSchema } from '../../util/argsFromSchema.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import schema from './accordion.component.yml';
import docs from './accordion.docs.js';
import template from './accordion.twig';
import './accordion.js';

const widthControls = createContainerWidthControls({
  componentName: 'Accordion',
});
const themeControls = createContainerThemeControls({
  componentName: 'Accordion',
});
const {
  accordion__heading,
  accordion__heading_level,
  accordion__text,
  accordion__items,
  accordion__show_controls,
  accordion__controls_label,
  accordion__expand_all_label,
  accordion__collapse_all_label,
  ...accordionFixture
} = argsFromSchema(schema.props);
const maxItemCount = accordion__items.length;

export default {
  title: 'Components/Accordion',
  tags: ['autodocs'],
  parameters: { docs },
  args: {
    ...widthControls.args,
    ...themeControls.args,
    accordion__heading,
    accordion__heading_level,
    accordion__text,
    accordion__item__heading_level: 3,
    accordion__item_count: maxItemCount,
    accordion__show_controls,
    accordion__controls_label,
    accordion__expand_all_label,
    accordion__collapse_all_label,
  },
  argTypes: {
    ...widthControls.argTypes,
    ...themeControls.argTypes,
    accordion__heading: {
      name: 'Section Heading',
      control: 'text',
      table: { category: 'Content' },
    },
    accordion__heading_level: {
      name: 'Section Heading Level',
      control: 'select',
      options:
        schema.props.properties.accordion__heading_level.enum.filter(Boolean),
      table: { category: 'Content' },
    },
    accordion__text: {
      name: 'Introductory Text',
      control: 'text',
      table: { category: 'Content' },
    },
    accordion__item__heading_level: {
      name: 'Item Heading Level',
      description:
        'Independent of the type size — item headings are set at the H5 size at every level.',
      control: 'select',
      options:
        schema.props.properties.accordion__item__heading_level.enum.filter(
          Boolean,
        ),
      table: { category: 'Content' },
    },
    accordion__item_count: {
      name: 'Accordion Items',
      control: { type: 'range', min: 1, max: maxItemCount, step: 1 },
      table: { category: 'Content' },
    },
    accordion__show_controls: {
      name: 'Show Expand/Collapse Controls',
      control: 'boolean',
      table: { category: 'Behavior' },
    },
    accordion__controls_label: {
      name: 'Controls Accessible Label',
      control: 'text',
      if: { arg: 'accordion__show_controls', truthy: true },
      table: { category: 'Behavior' },
    },
    accordion__expand_all_label: {
      name: 'Expand-all Label',
      control: 'text',
      if: { arg: 'accordion__show_controls', truthy: true },
      table: { category: 'Behavior' },
    },
    accordion__collapse_all_label: {
      name: 'Collapse-all Label',
      control: 'text',
      if: { arg: 'accordion__show_controls', truthy: true },
      table: { category: 'Behavior' },
    },
  },
  render: renderTwig(
    ({ width, theme, themeVariation, accordion__item_count, ...args }) =>
      template({
        ...accordionFixture,
        ...args,
        accordion__items: accordion__items.slice(0, accordion__item_count),
        accordion__width: width,
        accordion__theme: theme,
        accordion__theme__variation: themeVariation,
        accordion__bg_color: true,
      }),
  ),
};

export const Accordion = {};
