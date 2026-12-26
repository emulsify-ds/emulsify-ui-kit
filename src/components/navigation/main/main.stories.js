/**
 * @file Presents Main Menu navigation with responsive and long-title examples.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../../util/argsFromSchema.js';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../../util/storybookContainer.js';
import { createContainerWidthControls } from '../../../util/storybookContainerControls.js';
import {
  megaItems,
  submenuLayoutControl,
} from '../../../util/storybookMenu.js';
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
    main__submenu_layout: fixture.main__submenu_layout,
    longItemTitles: false,
  },
  argTypes: {
    ...widthControls.argTypes,
    main__submenu_layout: submenuLayoutControl,
    longItemTitles: {
      name: 'Long Item Titles',
      if: { arg: 'main__submenu_layout', eq: 'dropdown' },
      description:
        'Use longer link titles to preview how the menu responds to limited space.',
      control: 'boolean',
      table: { category: 'Content' },
    },
  },
  render: renderTwig(
    withStorybookContainer(({ longItemTitles, main__submenu_layout }) => {
      if (main__submenu_layout === 'mega') {
        return template({
          ...fixture,
          main__submenu_layout,
          main__items: megaItems,
        });
      }
      return template(
        longItemTitles
          ? { ...fixture, main__id: 'compact-main-nav', main__items: longItems }
          : { ...fixture },
      );
    }),
    { context: storybookContainerContext },
  ),
};

export const Main = {};
