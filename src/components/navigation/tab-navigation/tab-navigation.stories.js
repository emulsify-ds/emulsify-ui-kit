/**
 * @file Compares page links with in-page tabs and previews two rows of links.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../../util/argsFromSchema.js';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../../util/storybookContainer.js';
import { createContainerWidthControls } from '../../../util/storybookContainerControls.js';
import { loadStorybookIcons } from '../../../util/storybookIcons.js';
import '../base/base.js';
import schema from './tab-navigation.component.yml';
import docs from './tab-navigation.docs.js';
import template from './tab-navigation.twig';

const width = createContainerWidthControls({ componentName: schema.name });
const fixture = argsFromSchema(schema.props);
const content = fixture.tab_navigation__items;

// Only the kit ships the comparisons with Forms and Tabs.
const [example] = Object.values(
  import.meta.glob(
    '/src/storybook/examples/components/tab-navigation.component.js',
    { eager: true },
  ),
);
const previews = {
  account: 'Account',
  content: 'Content',
  secondRow: 'Second Row',
  manyLinks: 'Many Links',
  ...(example && { besideTabs: 'Beside Tabs' }),
};

function render({ tabNavigationPreview: preview, tab_navigation__alignment }) {
  const props = {
    ...fixture,
    tab_navigation__alignment,
    tab_navigation__secondary_items: [],
  };
  if (preview === 'account') {
    const navigation = template({
      ...props,
      tab_navigation__alignment: 'center',
      tab_navigation__items: [
        { title: 'Log in', url: '/user/login' },
        { title: 'Create new account', url: '/user/register' },
        { title: 'Reset your password', url: '/user/password', current: true },
      ],
    });
    return navigation + (example?.accountForm() ?? '');
  }
  if (preview === 'secondRow') {
    return template({
      ...props,
      tab_navigation__items: content.map((item) =>
        item.current
          ? { ...item, current: false, in_active_trail: true }
          : item,
      ),
      tab_navigation__secondary_items: [
        { title: 'Article details', url: '/edit' },
        { title: 'Publishing options', url: '/edit/publishing', current: true },
        { title: 'Search metadata', url: '/edit/metadata' },
      ],
    });
  }
  if (preview === 'manyLinks') {
    return template({
      ...props,
      tab_navigation__items: [
        { title: 'Overview', url: '/overview' },
        { title: 'Registration', url: '/registration' },
        { title: 'Participants', url: '/participants' },
        { title: 'Attendance', url: '/attendance' },
        { title: 'Feedback', url: '/feedback', current: true },
        { title: 'Reports', url: '/reports' },
      ],
    });
  }
  const navigation = template(props);
  return preview === 'besideTabs' && example
    ? example.besideTabs(navigation, tab_navigation__alignment, content)
    : navigation;
}

export default {
  title: 'Components/Navigation/Tab Navigation',
  tags: ['autodocs', 'experimental'],
  loaders: [() => loadStorybookIcons(['chevron-left', 'chevron-right'])],
  parameters: { docs },
  render: renderTwig(withStorybookContainer(render), {
    context: storybookContainerContext,
  }),
  args: {
    ...width.args,
    tabNavigationPreview: 'content',
    tab_navigation__alignment: fixture.tab_navigation__alignment,
  },
  argTypes: {
    ...width.argTypes,
    tabNavigationPreview: {
      name: 'Tab Navigation Preview',
      control: { type: 'select', labels: previews },
      options: Object.keys(previews),
      table: { category: 'Appearance' },
    },
    tab_navigation__alignment: {
      name: 'Tab Navigation Alignment',
      if: { arg: 'tabNavigationPreview', neq: 'account' },
      control: {
        type: 'select',
        labels: { left: 'Left', center: 'Center', right: 'Right' },
      },
      options:
        schema.props.properties.tab_navigation__alignment.enum.filter(Boolean),
      table: { category: 'Appearance' },
    },
  },
};

export const TabNavigation = {};
