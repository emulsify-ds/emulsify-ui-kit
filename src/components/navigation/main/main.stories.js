/**
 * @file Presents Main Menu navigation with responsive and long-title examples.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../../util/storybookContainer.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../../util/storybookContainerControls.js';
import schema from './main.component.yml';
import docs from './main.docs.js';
import template from './main.twig';
import '../../cta/cta.js';
import '../base/base.js';
import './main.js';

const widthControls = createContainerWidthControls({
  componentName: schema.name,
  defaultWidth: 'wide',
});
const themeControls = createContainerThemeControls({
  componentName: schema.name,
});
const fixture = argsFromSchema(schema.props);
const longItems = [
  { title: 'Books and digital resources', url: '/collections' },
  { title: 'Accessibility and visitor information', url: '/visit' },
  { title: 'Community programs and library events', url: '/programs' },
  { title: 'Borrowing and renewing library materials', url: '/borrow' },
];

export default {
  title: 'Components/Navigation/Main',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        {
          name: 'Components/Navigation/Main: Compact',
          args: { width: 'narrow', longItemTitles: true },
        },
      ],
    },
  },
  args: {
    ...widthControls.args,
    ...themeControls.args,
    longItemTitles: false,
  },
  argTypes: {
    ...widthControls.argTypes,
    ...themeControls.argTypes,
    longItemTitles: {
      name: 'Long Item Titles',
      description:
        'Use longer link titles to preview how the menu responds to limited space.',
      control: 'boolean',
      table: { category: 'Content' },
    },
  },
  render: renderTwig(
    withStorybookContainer(({ longItemTitles }) =>
      template(
        longItemTitles
          ? { ...fixture, main__id: 'compact-main-nav', main__items: longItems }
          : { ...fixture },
      ),
    ),
  ),
};

export const Main = {};
