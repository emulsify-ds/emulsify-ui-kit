/**
 * @file Presents Components/Pull Quote examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import { createContainerThemeControls } from '../../util/storybookContainerControls.js';
import schema from './pull-quote.component.yml';
import docs from './pull-quote.docs.js';
import pullQuoteTwig from './pull-quote.twig';

const themeControls = createContainerThemeControls();

export default {
  title: 'Components/Pull Quote',
  tags: ['autodocs'],
  parameters: { docs },
  render: renderTwig(withStorybookContainer(pullQuoteTwig)),
  args: {
    ...argsFromSchema(schema.props),
    ...themeControls.args,
  },
  argTypes: {
    ...themeControls.argTypes,
    pull_quote__style: {
      control: 'select',
      options: schema.props.properties.pull_quote__style.enum.filter(Boolean),
    },
  },
};

export const BarLeft = {};
export const BarRight = {
  args: { pull_quote__style: 'bar-right' },
};
export const QuoteLeft = {
  args: { pull_quote__style: 'quote-left' },
};
export const WithoutAttribution = {
  args: {
    pull_quote__attribution: null,
    pull_quote__attribution_secondary: null,
  },
};
