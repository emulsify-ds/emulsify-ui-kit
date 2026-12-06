/**
 * @file Verifies Pager rendering and supported inputs.
 */

import { createTwigTestRenderer } from '../../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:pager');

function renderPager(props) {
  document.body.innerHTML = template.render(props);
  return document.body.firstElementChild;
}

test('renders the current page and named controls in navigation order', () => {
  const nav = renderPager({
    pager__current: 8,
    pager__items: {
      first: { href: '?page=0' },
      previous: { href: '?page=6' },
      pages: {
        7: { href: '?page=6' },
        8: { href: '?page=7' },
        9: { href: '?page=8' },
      },
      next: { href: '?page=8' },
      last: { href: '?page=19' },
    },
    pager__ellipses: { previous: true, next: true },
  });
  expect(nav.matches('nav.base-menu[aria-label="Pagination"]')).toBe(true);
  expect(
    nav.querySelector(':scope > ul.pager__items.base-menu__list[role="list"]'),
  ).not.toBeNull();
  expect(nav.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
  expect(nav.querySelector('span[aria-current="page"]').textContent).toBe(
    'Page 8',
  );
  expect(
    [...nav.querySelectorAll('a .visually-hidden')].map((label) =>
      label.textContent.trim(),
    ),
  ).toEqual([
    'First page',
    'Previous page',
    'Page',
    'Page',
    'Next page',
    'Last page',
  ]);
  expect(nav.querySelector('a[rel="next"]').getAttribute('href')).toBe(
    '?page=8',
  );
  expect(nav.querySelectorAll('li.pager__item--ellipsis')).toHaveLength(2);
});

test('renders a Drupal mini pager and omits an empty pager', () => {
  expect(renderPager({ pager__items: {} })).toBeNull();
  const nav = renderPager({
    pager__items: {
      current: 2,
      previous: { href: '?page=0' },
      next: { href: '?page=2' },
    },
    pager__fallback_label: 'Search results',
    pagination_id: 'pager-1',
  });
  expect(nav.getAttribute('aria-label')).toBe('Search results');
  expect(nav.querySelector('[aria-current="page"]').textContent).toBe('Page 2');
  expect(nav.querySelectorAll('a')).toHaveLength(2);
});

test('drops rejected controls and displays rejected page links as text', () => {
  const rejected = { href: 'javascript:alert(1)' };
  expect(renderPager({ pager__items: { first: rejected } })).toBeNull();

  const nav = renderPager({
    pager__current: 3,
    pager__items: {
      previous: rejected,
      pages: { 1: rejected, 2: { href: '?page=1' }, 3: { href: '?page=2' } },
      next: { href: '?page=3' },
    },
  });
  expect(nav.querySelector('.pager__item--previous')).toBeNull();
  expect(nav.querySelector('li:first-child > span').textContent).toBe('Page 1');
  expect(
    [...nav.querySelectorAll('a')].map((link) => link.getAttribute('href')),
  ).toEqual(['?page=1', '?page=3']);
});
