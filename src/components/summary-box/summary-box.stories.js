/**
 * @file Presents Summary Box examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../util/storybookContainer.js';
import { createContainerWidthControls } from '../../util/storybookContainerControls.js';
import schema from './summary-box.component.yml';
import docs from './summary-box.docs.js';
import template from './examples/_summary-box-preview.twig';

const width = createContainerWidthControls({
  componentName: 'Summary Box',
  defaultWidth: 'narrow',
});
const fixture = argsFromSchema(schema.props);
const nextSteps = {
  summary_box__heading: 'After you reserve',
  summary_box__content:
    '<p>Watch for a confirmation email with your pickup time. If your plans change, <a href="/reservations">update your reservation</a> before pickup.</p>',
};
const relatedTags = [
  { title: 'Community' },
  { title: 'Outdoors', url: '/topics/outdoors', color: 'green' },
];

export default {
  title: 'Components/Summary Box',
  tags: ['autodocs', 'experimental'],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        {
          name: 'Components/Summary Box: Next Steps',
          args: { summaryBoxExample: 'next-steps' },
        },
      ],
    },
  },
  render: renderTwig(
    withStorybookContainer(({ summaryBoxExample }) => {
      const showNextSteps = summaryBoxExample === 'next-steps';
      return template({
        summary_box: {
          ...fixture,
          ...(showNextSteps ? nextSteps : {}),
          summary_box__id: 'summary-box-preview',
        },
        tags: showNextSteps ? relatedTags : [],
      });
    }),
    { context: storybookContainerContext },
  ),
  args: {
    ...width.args,
    summaryBoxExample: 'key-points',
  },
  argTypes: {
    ...width.argTypes,
    summaryBoxExample: {
      name: 'Summary Box Example',
      control: {
        type: 'select',
        labels: { 'key-points': 'Key Points', 'next-steps': 'Next Steps' },
      },
      options: ['key-points', 'next-steps'],
      table: { category: 'Content' },
    },
  },
};

export const SummaryBox = {};
