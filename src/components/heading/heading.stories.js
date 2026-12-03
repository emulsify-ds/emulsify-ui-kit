/**
 * @file Previews heading levels, typographic sizes, and links.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import { createContainerThemeControls } from '../../util/storybookContainerControls.js';
import schema from './heading.component.yml';
import docs from './heading.docs.js';
import headingTwig from './heading.twig';

const themeControls = createContainerThemeControls({
  componentName: 'Heading',
});
const { heading__content, heading__level, ...fixture } = argsFromSchema(
  schema.props,
);
const sizeLabels = {
  match: 'Match Level',
  h1: 'H1',
  h2: 'H2',
  h3: 'H3',
  h4: 'H4',
  h5: 'H5',
  h6: 'H6',
  display: 'Display',
};
const levels = schema.props.properties.heading__level.enum.filter(Boolean);
const content = { category: 'Content' };

export default {
  title: 'Components/Heading',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        {
          name: 'Components/Heading: Display',
          args: {
            headingSize: 'display',
            heading__content: 'Explore the library',
            heading__level: 2,
          },
        },
        {
          name: 'Components/Heading: Linked',
          args: {
            linkHeading: true,
            heading__content: 'Browse components',
            heading__level: 2,
          },
        },
      ],
    },
  },
  render: renderTwig(
    withStorybookContainer(
      ({ headingSize, linkHeading, heading__content, heading__level }) =>
        headingTwig({
          ...fixture,
          heading__content,
          heading__level,
          heading__modifiers: headingSize === 'match' ? [] : [headingSize],
          heading__url: linkHeading ? '#components' : null,
        }),
    ),
  ),
  args: {
    ...themeControls.args,
    headingSize: 'match',
    heading__content,
    heading__level,
    linkHeading: false,
  },
  argTypes: {
    ...themeControls.argTypes,
    headingSize: {
      name: 'Heading Size',
      description:
        'Changes the visual size independently of the heading level.',
      control: { type: 'select', labels: sizeLabels },
      options: Object.keys(sizeLabels),
      table: { category: 'Appearance' },
    },
    heading__content: {
      name: 'Heading Text',
      control: 'text',
      table: content,
    },
    heading__level: {
      name: 'Heading Level',
      control: {
        type: 'select',
        labels: Object.fromEntries(levels.map((level) => [level, `H${level}`])),
      },
      options: levels,
      table: content,
    },
    linkHeading: {
      name: 'Link Heading',
      control: 'boolean',
      table: content,
    },
  },
};

export const Heading = {};
