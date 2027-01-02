/**
 * @file Presents quotation, attribution, and appearance controls for Pull Quote.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { storybookContainerContext } from '../../util/storybookContainer.js';
import {
  createContainerWidthControls,
  gradientControl,
} from '../../util/storybookContainerControls.js';
import schema from './pull-quote.component.yml';
import docs from './pull-quote.docs.js';
import template from './pull-quote.twig';

const { properties } = schema.props;
const widthControls = createContainerWidthControls({
  componentName: 'Pull Quote',
  defaultWidth: properties.pull_quote__width.default,
});
const {
  pull_quote__gradient,
  pull_quote__quote,
  pull_quote__name,
  pull_quote__subtitle,
  pull_quote__style,
  pull_quote__image_layout,
  pull_quote__image: image,
  ...fixture
} = argsFromSchema(schema.props);
const appearance = { category: 'Appearance' };
const content = { category: 'Content' };

export default {
  title: 'Components/Pull Quote',
  tags: ['autodocs'],
  parameters: { docs },
  render: renderTwig(
    ({ width, colorway, colorwayVariation, showImage, ...args }) =>
      template({
        ...fixture,
        ...args,
        pull_quote__width: width,
        pull_quote__colorway: colorway,
        pull_quote__colorway__variation: colorwayVariation,
        pull_quote__show_background: true,
        pull_quote__image: showImage ? image : null,
      }),
    { context: storybookContainerContext },
  ),
  args: {
    ...widthControls.args,
    pull_quote__gradient,
    pull_quote__style,
    pull_quote__image_layout,
    pull_quote__quote,
    pull_quote__name,
    pull_quote__subtitle,
    showImage: true,
  },
  argTypes: {
    ...widthControls.argTypes,
    pull_quote__gradient: gradientControl,
    pull_quote__style: {
      name: 'Pull Quote Style',
      control: {
        type: 'select',
        labels: { 'quote-mark': 'Quote Mark', bar: 'Bar' },
      },
      options: properties.pull_quote__style.enum.filter(Boolean),
      table: appearance,
    },
    pull_quote__image_layout: {
      name: 'Image Layout',
      control: {
        type: 'select',
        labels: { avatar: 'Avatar', portrait: 'Portrait' },
      },
      options: properties.pull_quote__image_layout.enum.filter(Boolean),
      if: { arg: 'showImage', truthy: true },
      table: appearance,
    },
    pull_quote__quote: {
      name: 'Quote',
      control: 'text',
      table: content,
    },
    pull_quote__name: {
      name: 'Name',
      control: 'text',
      table: content,
    },
    pull_quote__subtitle: {
      name: 'Subtitle',
      control: 'text',
      table: content,
    },
    showImage: {
      name: 'Show Image',
      control: 'boolean',
      table: content,
    },
  },
};

export const PullQuote = {};
