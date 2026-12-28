/**
 * @file Compares page links with in-page tabs and previews two rows of links.
 */

import { renderTwig } from '@emulsify/core/storybook';
import grid from '../../../layout/grid/grid.twig';
import { argsFromSchema } from '../../../util/argsFromSchema.js';
import { tabNavigationExamples } from '../../../util/storybook-section-states.js';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../../util/storybookContainer.js';
import { createContainerWidthControls } from '../../../util/storybookContainerControls.js';
import { loadStorybookIcons } from '../../../util/storybookIcons.js';
import '../../cta/cta.js';
import cta from '../../cta/cta.twig';
import formElement from '../../forms/_form-element.twig';
import formLabel from '../../forms/_form-label.twig';
import input from '../../forms/_input.twig';
import forms from '../../forms/forms.twig';
import heading from '../../heading/heading.twig';
import '../base/base.js';
import schema from './tab-navigation.component.yml';
import docs from './tab-navigation.docs.js';
import template from './tab-navigation.twig';

const width = createContainerWidthControls({ componentName: schema.name });
const fixture = argsFromSchema(schema.props);
const content = fixture.tab_navigation__items;

// The Tabs widget is optional in a theme that installs Tab Navigation.
const comparison = import.meta.env
  ? import.meta.glob(['../../tabs/tabs.twig', '../../tabs/tabs.js'], {
      eager: true,
    })
  : {};
const tabs = comparison['../../tabs/tabs.twig']?.default;
const previews = {
  account: 'Account',
  content: 'Content',
  secondRow: 'Second Row',
  manyLinks: 'Many Links',
  ...(tabs && { besideTabs: 'Beside Tabs' }),
};

function accountForm() {
  const id = 'password-reset-email';
  const email = formElement({
    label_display: 'before',
    label: formLabel({
      title: 'Email address',
      form_label__attributes: { for: id },
    }),
    children: input({
      input__attributes: { id, type: 'email', autocomplete: 'email' },
    }),
  });
  return forms({
    forms__attributes: {
      'aria-label': 'Reset your password',
      // The preview never submits an address to a server.
      method: 'dialog',
      style: 'max-inline-size: 28rem; margin: var(--space-24) auto 0',
    },
    forms__fields_content:
      email +
      cta({
        cta__element: 'button',
        cta__button_type: 'submit',
        cta__text: 'Send reset link',
        cta__modifiers: ['primary'],
      }),
  });
}

function besideTabs(navigation, alignment) {
  const panels = {
    View: 'Read the published article.',
    Edit: 'Change the title or body of the article.',
    Revisions: 'Compare the last two versions.',
    Delete: 'Review the article before deleting it.',
  };
  const widget = tabs({
    tabs__id: 'article-tasks',
    tabs__label: 'Article tasks',
    tabs__alignment: alignment,
    tabs__width: 'full',
    tabs__spacing: 'none',
    tabs__active: 'edit',
    tabs__items: content.map(({ title }) => ({
      id: title.toLowerCase(),
      label: title,
      content: panels[title],
    })),
  });
  const column = (title, bar) => {
    const label = heading({
      heading__level: 2,
      heading__modifiers: ['h4'],
      heading__attributes: { style: 'margin-block-end: var(--space-16)' },
      heading__content: title,
    });
    return `<div>${label}${bar}</div>`;
  };
  return grid({
    grid__columns: 2,
    grid__content:
      column('Tab Navigation', navigation) + column('Tabs', widget),
  });
}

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
    return navigation + accountForm();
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
  return preview === 'besideTabs' && tabs
    ? besideTabs(navigation, tab_navigation__alignment)
    : navigation;
}

export default {
  title: 'Components/Navigation/Tab Navigation',
  tags: ['autodocs', 'experimental'],
  loaders: [() => loadStorybookIcons(['chevron-left', 'chevron-right'])],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: tabNavigationExamples.filter(
        ({ args }) => previews[args.tabNavigationPreview],
      ),
    },
  },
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
