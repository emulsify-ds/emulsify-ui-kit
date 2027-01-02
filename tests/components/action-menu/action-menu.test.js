/**
 * @file Checks native popover wiring and ordinary link and button semantics.
 */
import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const menu = loadTemplate('emulsify-ui-kit:action-menu');

function render(props = {}) {
  document.body.innerHTML = menu.render({
    action_menu__id: 'article-actions',
    action_menu__items: [
      { text: 'Copy link', icon: 'copy', attributes: { 'data-copy': '123' } },
      { text: 'Delete', url: '/delete?id=42&view=list', tone: 'danger' },
    ],
    ...props,
  });
  return document.querySelector('.js-action-menu');
}

test('pairs the adjacent toggle and native action list without menu roles', () => {
  const root = render();
  const button = root.querySelector('.js-action-menu__toggle');
  const card = button.nextElementSibling;
  const list = card.querySelector('.js-action-menu__list');
  expect(card.matches('div.js-action-menu__card[role="group"]')).toBe(true);
  expect(list.getAttribute('role')).toBe('list');
  expect(list.hasAttribute('popover')).toBe(false);
  expect(root.dataset.actionMenuPlacement).toBe('below');
  expect(button.textContent.trim()).toBe('Actions');
  expect(button.type).toBe('button');
  expect(button.dataset.ctaVariant).toBe('secondary');
  expect(button.getAttribute('popovertarget')).toBe(card.id);
  expect(card.id).toBe('article-actions');
  expect(card.getAttribute('popover')).toBe('auto');
  expect(list.tagName).toBe('UL');
  expect(list.querySelectorAll('li')).toHaveLength(2);
  expect(
    root.querySelector('[role^="menu"], [aria-expanded], [tabindex]'),
  ).toBeNull();
  const copy = list.querySelector('button');
  expect(copy.type).toBe('button');
  expect(copy.dataset.copy).toBe('123');
  expect(copy.querySelector('svg').getAttribute('aria-hidden')).toBe('true');
  const link = list.querySelector('a');
  expect(link.getAttribute('href')).toBe('/delete?id=42&view=list');
  expect(link.parentElement.dataset.actionMenuTone).toBe('danger');
});

test('keeps an icon-only trigger named and forwards the group attributes', () => {
  const root = render({
    action_menu__label: 'Share article',
    action_menu__show_label: false,
    action_menu__alignment: 'right',
    action_menu__attributes: { class: 'article', id: 'sharing' },
    action_menu__blockname: 'page',
    action_menu__additional_classes: ['compact'],
    action_menu__modifiers: ['local'],
  });
  expect(root.id).toBe('sharing');
  expect([...root.classList]).toEqual(
    expect.arrayContaining(['article', 'compact', 'action-menu']),
  );
  expect(root.dataset.actionMenuAlignment).toBe('right');
  const toggle = root.querySelector('[popovertarget]');
  expect(toggle.getAttribute('aria-label')).toBe('Share article');
  expect(toggle.textContent.trim()).toBe('');
  expect(toggle.querySelector('svg')).not.toBeNull();
});

test('keeps one CTA and swaps decorative icons without renaming the trigger', () => {
  const root = render({
    action_menu__label: 'Share',
    action_menu__icon: 'share',
    action_menu__variant: 'primary',
    action_menu__size: 'small',
    action_menu__placement: 'beside',
  });
  const toggle = root.firstElementChild;
  expect(root.dataset.actionMenuPlacement).toBe('beside');
  expect(toggle.textContent.trim()).toBe('Share');
  expect(toggle.dataset.ctaVariant).toBe('primary');
  expect(toggle.dataset.ctaSize).toBe('small');
  const icons = toggle.querySelectorAll('svg[aria-hidden="true"]');
  expect(icons).toHaveLength(2);
  expect(icons[0].matches('.action-menu__icon--closed')).toBe(true);
  expect(icons[1].matches('.action-menu__icon--open')).toBe(true);
  expect(icons[1].nextSibling.textContent.trim()).toBe('Share');
  expect(toggle.nextElementSibling.matches('[popover]')).toBe(true);
});

test.each([0, 1, 2, 3, 4, 5, 6, 7])(
  'composes independent header parts (mask %i)',
  (mask) => {
    const heading = mask & 1 ? 'Spring concert' : '';
    const description = mask & 2 ? 'Wed at 6 pm, 20 seats' : '';
    const extra = mask & 4 ? '<button>Copy</button>' : '';
    const card = render({
      action_menu__heading: heading,
      action_menu__description: description,
      action_menu__header_content: extra,
      action_menu__close_label: 'Dismiss',
    }).querySelector('.js-action-menu__card');
    const header = card.querySelector('.action-menu__header');
    const title = header.querySelector('p.action-menu__heading');
    expect(header.matches('.action-menu__header--dock')).toBe(mask === 0);
    expect(header.querySelector('h1,h2,h3,h4,h5,h6')).toBeNull();
    expect(title.textContent).toBe(heading || 'Actions');
    expect(title.matches('.action-menu__heading--fallback')).toBe(!heading);
    expect(card.getAttribute('aria-labelledby')).toBe(
      heading ? title.id : null,
    );
    expect(card.getAttribute('aria-label')).toBe(heading ? null : 'Actions');
    expect(header.querySelector('.action-menu__description')?.textContent).toBe(
      description || undefined,
    );
    expect(
      header.querySelector('.action-menu__content')?.innerHTML.trim(),
    ).toBe(extra || undefined);
    const close = header.querySelector('button.action-menu__close');
    expect(close.type).toBe('button');
    expect(close.getAttribute('aria-label')).toBe('Dismiss');
    expect(close.getAttribute('popovertargetaction')).toBe('hide');
    expect(close.getAttribute('popovertarget')).toBe(card.id);
  },
);

test('groups bands last in source order, independently of tone and rendered markup', () => {
  const root = render({
    action_menu__items: [
      { text: 'Publish', highlight: true, description: 'Make public' },
      { text: 'Unpublish', tone: 'danger' },
      {
        content: '<a class="use-ajax" href="/delete">Delete</a>',
        tone: 'danger',
        highlight: true,
        description: 'Ignored',
      },
      { text: 'Edit', url: '/edit', description: 'Edit this draft' },
    ],
  });
  const items = [...root.querySelectorAll('li')];
  const [danger, edit, publish, remove] = items;
  expect(
    items.map((item) => item.hasAttribute('data-action-menu-highlight')),
  ).toEqual([false, false, true, true]);
  expect(danger.dataset.actionMenuTone).toBe('danger');
  expect(danger.textContent.trim()).toBe('Unpublish');
  expect(publish.dataset.actionMenuTone).toBeUndefined();
  expect(remove.dataset.actionMenuTone).toBe('danger');
  expect(remove.textContent.trim()).toBe('Delete');
  expect(
    remove.querySelector('.use-ajax').getAttribute('aria-describedby'),
  ).toBeNull();
  for (const [item, name, help] of [
    [edit, 'Edit', 'Edit this draft'],
    [publish, 'Publish', 'Make public'],
  ]) {
    const action = item.firstElementChild;
    const label = document.getElementById(
      action.getAttribute('aria-labelledby'),
    );
    const description = document.getElementById(
      action.getAttribute('aria-describedby'),
    );
    expect(label.textContent).toBe(name);
    expect(description.textContent).toBe(help);
    expect(description.previousElementSibling).toBe(label);
  }
});

test('keeps rendered actions, explicit submit attributes and safe URLs', () => {
  const root = render({
    action_menu__base_class: 'custom',
    action_menu__items: [
      {
        content:
          '<a class="use-ajax" href="/delete?token=abc" data-dialog-type="modal">Confirm</a>',
        tone: 'danger',
      },
      {
        text: 'Save',
        button_type: 'submit',
        attributes: { form: 'changes', name: 'operation', value: 'save' },
      },
      { text: 'Cancel', button_type: 'invalid' },
      { text: 'Email', url: 'mailto:hello@example.org' },
      { text: 'Invalid', url: 'javascript:alert(1)' },
      {},
    ],
  });
  const list = root.querySelector('.js-action-menu__list');
  expect(list.children).toHaveLength(4);
  const link = list.querySelector('.use-ajax');
  expect(link.getAttribute('href')).toBe('/delete?token=abc');
  expect(link.dataset.dialogType).toBe('modal');
  expect(link.parentElement.dataset.actionMenuTone).toBe('danger');
  expect(
    list.querySelector('[form="changes"][name="operation"][type="submit"]')
      .value,
  ).toBe('save');
  expect(list.querySelector('[type="button"]').textContent.trim()).toBe(
    'Cancel',
  );
  expect(list.querySelector('[href^="mailto:"]')).not.toBeNull();
});

test('omits a menu without usable actions even with a header', () => {
  expect(render({ action_menu__items: [] })).toBeNull();
  expect(
    render({
      action_menu__heading: 'Draft',
      action_menu__items: [{ text: 'Unsafe', url: 'javascript:alert(1)' }],
    }),
  ).toBeNull();
});

test('only icon buttons have a start hint and still target the card', () => {
  expect(render().querySelector('.js-tooltip')).toBeNull();
  const root = render({ action_menu__show_label: false });
  const toggle = root.querySelector('.js-action-menu__toggle');
  const hint = toggle.closest('.js-tooltip');
  expect(hint.dataset.tooltipPlacement).toBe('start');
  expect(hint.querySelector('[popover=hint]').textContent.trim()).toBe(
    toggle.getAttribute('aria-label'),
  );
  expect(toggle.getAttribute('popovertarget')).toBe(
    root.querySelector('.js-action-menu__card').id,
  );
});

test('keeps the original native button without Tooltip installed', () => {
  const { loadTemplate: load } = createTwigTestRenderer({
    exclude: ['src/components/tooltip/tooltip.twig'],
  });
  document.body.innerHTML = load('emulsify-ui-kit:action-menu').render({
    action_menu__id: 'fallback',
    action_menu__items: [{ text: 'Copy' }],
    action_menu__show_label: false,
  });
  const button = document.querySelector('button[popovertarget=fallback]');
  expect(button.getAttribute('aria-label')).toBe('Actions');
  expect(button.nextElementSibling.matches('#fallback[popover=auto]')).toBe(
    true,
  );
});
