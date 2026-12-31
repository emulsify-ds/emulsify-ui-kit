/**
 * @file Adds a reset form and a comparison with Tabs to Tab Navigation.
 */

import grid from '../../../layout/grid/grid.twig';
import '../../../components/cta/cta.js';
import cta from '../../../components/cta/cta.twig';
import formElement from '../../../components/forms/_form-element.twig';
import formLabel from '../../../components/forms/_form-label.twig';
import input from '../../../components/forms/_input.twig';
import forms from '../../../components/forms/forms.twig';
import heading from '../../../components/heading/heading.twig';
import '../../../components/tabs/tabs.js';
import tabs from '../../../components/tabs/tabs.twig';

export function accountForm() {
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

export function besideTabs(navigation, alignment, content) {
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
