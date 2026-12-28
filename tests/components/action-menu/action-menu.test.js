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
  const list = button.nextElementSibling;
  expect(button.textContent.trim()).toBe('Actions');
  expect(button.type).toBe('button');
  expect(button.dataset.ctaVariant).toBe('secondary');
  expect(button.getAttribute('popovertarget')).toBe(list.id);
  expect(list.id).toBe('article-actions');
  expect(list.getAttribute('popover')).toBe('auto');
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

test('renders a separate CTA and keeps the action list scoped to its toggle', () => {
  const root = render({
    action_menu__label: 'More actions for Spring concert',
    action_menu__main_action: {
      text: 'Edit',
      url: '/edit',
      icon: 'edit',
      attributes: { hreflang: 'en' },
    },
    action_menu__variant: 'primary',
    action_menu__size: 'small',
  });
  const main = root.firstElementChild;
  expect(main.getAttribute('href')).toBe('/edit');
  expect(main.hreflang).toBe('en');
  expect(main.querySelector('svg')).not.toBeNull();
  const toggle = main.nextElementSibling;
  expect(toggle.textContent.trim()).toBe('');
  expect(toggle.getAttribute('aria-label')).toBe(
    'More actions for Spring concert',
  );
  for (const cta of [main, toggle]) {
    expect(cta.dataset.ctaVariant).toBe('primary');
    expect(cta.dataset.ctaSize).toBe('small');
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

test('omits an empty menu and keeps a standalone main action', () => {
  expect(render({ action_menu__items: [] })).toBeNull();
  const root = render({
    action_menu__items: [],
    action_menu__main_action: { text: 'Edit', url: '/edit' },
  });
  expect(root.querySelector('a').textContent.trim()).toBe('Edit');
  expect(root.querySelector('button, ul')).toBeNull();
});
