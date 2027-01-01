/** @file Shows scores with and without a review count. */
import { renderTwig } from '@emulsify/core/storybook';

import { argsFromSchema } from '../../util/argsFromSchema.js';
import { ratingExamples } from '../../util/storybook-section-states.js';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../util/storybookContainer.js';
import { createContainerWidthControls } from '../../util/storybookContainerControls.js';
import schema from './rating.component.yml';
import docs from './rating.docs.js';
import template from './rating.twig';

const width = createContainerWidthControls({ componentName: schema.name });
const fixture = argsFromSchema(schema.props);
const previews = Object.fromEntries(
  ratingExamples.map(({ name, args }) => [args.preview, name.split(': ')[1]]),
);

function render({ preview, ...args }) {
  const props = { ...fixture, ...args };
  switch (preview) {
    case 'zero':
      return template({ ...props, rating__value: 0, rating__count: null });
    case 'two':
      return template({ ...props, rating__value: 2, rating__url: null });
    case 'full':
      return template({ ...props, rating__value: 5 });
    case 'small':
      return template({
        ...props,
        rating__size: 'small',
        rating__show_label: false,
      });
    case 'large':
      return template({ ...props, rating__size: 'large' });
    case 'rtl':
      return template({
        ...props,
        rating__attributes: { dir: 'rtl', lang: 'ar' },
        rating__label: '٣٫٥ من ٥',
        rating__count: '١٢٨ مراجعة',
      });
    default:
      return template(props);
  }
}

export default {
  title: 'Components/Rating',
  tags: ['autodocs', 'experimental'],
  parameters: { docs },
  render: renderTwig(withStorybookContainer(render), {
    context: storybookContainerContext,
  }),
  args: { ...width.args, preview: 'average' },
  argTypes: {
    ...width.argTypes,
    preview: {
      name: 'Rating Preview',
      control: { type: 'select', labels: previews },
      options: Object.keys(previews),
      table: { category: 'Appearance' },
    },
  },
};

export const Rating = {};
