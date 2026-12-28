/**
 * @file Verifies independent page-link rows, current states and caller markup.
 */
import { createTwigTestRenderer } from '../../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const navigation = loadTemplate('emulsify-ui-kit:tab-navigation');

function render(props = {}) {
  document.body.innerHTML = navigation.render(props);
  return [...document.querySelectorAll('nav')];
}

const view = { title: 'View', url: '/view' };
const edit = { title: 'Edit', url: '/edit', current: true };

test('renders page links and keeps caller attributes on the group', () => {
  const [row] = render({
    tab_navigation__items: [view, { ...edit, below: [view] }],
    tab_navigation__attributes: { id: 'tasks', class: 'article' },
    tab_navigation__additional_classes: ['wide'],
    tab_navigation__blockname: 'header',
    tab_navigation__modifiers: ['local'],
  });
  expect(row.parentElement.id).toBe('tasks');
  expect(row.parentElement.classList).toContain('wide');
  expect(row.parentElement.classList).toContain('article');
  expect(row.parentElement.classList).toContain('tab-navigation');
  expect(row.parentElement.dataset.tabNavigationAlignment).toBe('left');
  expect(row.getAttribute('aria-label')).toBe('Page tabs');
  expect(row.querySelectorAll('a')).toHaveLength(2);
  expect(row.querySelector('[aria-current="page"]').getAttribute('href')).toBe(
    '/edit',
  );
  expect(document.querySelector('[role^="tab"], [aria-selected]')).toBeNull();
  expect(document.querySelectorAll('nav')).toHaveLength(1);
});

test('keeps the parent selected and marks only the secondary destination as this page', () => {
  const rows = render({
    tab_navigation__items: {
      view,
      edit: {
        ...edit,
        current: false,
        in_active_trail: true,
        link_attributes: { class: ['editor'], hreflang: 'en' },
      },
    },
    tab_navigation__secondary_items: [
      {
        title: 'Options',
        url: '/edit/options',
        in_active_trail: true,
        current: true,
      },
    ],
    tab_navigation__alignment: 'right',
    tab_navigation__label: 'Article',
    tab_navigation__secondary_label: 'Editing',
  });
  expect(rows.map((row) => row.getAttribute('aria-label'))).toEqual([
    'Article',
    'Editing',
  ]);
  expect(rows[0].parentElement.dataset.tabNavigationAlignment).toBe('right');
  for (const row of rows) {
    expect(row.querySelectorAll('.js-menu__scroller')).toHaveLength(1);
    expect(row.querySelectorAll('[data-menu-scroll]')).toHaveLength(2);
    expect(row.querySelectorAll('[aria-current]')).toHaveLength(1);
  }
  const parent = rows[0].querySelector('[aria-current="true"]');
  expect(parent.classList).toContain('editor');
  expect(parent.hreflang).toBe('en');
  expect(parent.getAttribute('href')).toBe('/edit');
  expect(
    rows[1].querySelector('[aria-current="page"]').getAttribute('href'),
  ).toBe('/edit/options');
});

test('omits empty rows and skips unsafe or unnamed links', () => {
  expect(render()).toHaveLength(0);
  expect(document.body.innerHTML.trim()).toBe('');
  const rows = render({
    tab_navigation__items: [
      { title: 'No link' },
      { title: 'Bad', url: 'javascript:alert(1)' },
    ],
    tab_navigation__secondary_items: [
      { url: '/blank' },
      { text: 'More & less', href: '/more' },
    ],
    tab_navigation__alignment: 'center',
  });
  expect(rows).toHaveLength(1);
  expect(rows[0].parentElement.dataset.tabNavigationAlignment).toBe('center');
  expect(rows[0].getAttribute('aria-label')).toBe('Secondary page tabs');
  expect(rows[0].querySelectorAll('a')).toHaveLength(1);
  expect(rows[0].querySelector('a').textContent).toBe('More & less');
});
