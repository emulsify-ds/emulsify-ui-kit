/**
 * @file Verifies Breadcrumbs rendering and supported inputs.
 */

import { createTwigTestRenderer } from '../../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:breadcrumbs');

function renderBreadcrumbs(props) {
  document.body.innerHTML = template.render(props);
  return document.body.firstElementChild;
}

test('renders an ordered, labelled trail with one current page', () => {
  const nav = renderBreadcrumbs({
    breadcrumbs__items: [
      { url: '/', text: 'Home' },
      { url: '/events', text: 'Events' },
      { url: '/events/workshops', text: 'Workshops' },
    ],
  });
  expect(nav.matches('nav.base-menu[aria-label="Breadcrumb"]')).toBe(true);
  expect(
    nav.querySelector(
      '.js-menu__scroller > ol.breadcrumbs__list.base-menu__list[role="list"]',
    ),
  ).not.toBeNull();
  expect(nav.dataset.menuScrollStart).toBe('end');
  expect(nav.querySelectorAll('.js-menu__scroll[hidden]')).toHaveLength(2);
  expect(nav.hasAttribute('id')).toBe(false);
  expect(nav.querySelectorAll('ol > li')).toHaveLength(3);
  expect(
    [...nav.querySelectorAll('a')].map((link) => link.getAttribute('href')),
  ).toEqual(['/', '/events']);
  expect(
    nav.querySelector('li:last-child [aria-current="page"]').textContent,
  ).toBe('Workshops');
  expect(nav.querySelectorAll('[aria-current]')).toHaveLength(1);
  expect(
    nav.querySelector('.breadcrumbs__separator').getAttribute('aria-hidden'),
  ).toBe('true');
});

test('renders mapped Drupal breadcrumbs and omits an empty trail', () => {
  expect(renderBreadcrumbs({ breadcrumbs__items: [] })).toBeNull();
  const nav = renderBreadcrumbs({
    breadcrumbs__items: [{ text: 'Home', url: '/' }, { text: 'Library' }],
    breadcrumbs__label: 'Site breadcrumb',
    breadcrumbs__attributes: { class: ['example'], id: 'trail' },
  });
  expect(
    nav.matches('nav.breadcrumbs.example#trail[aria-label="Site breadcrumb"]'),
  ).toBe(true);
  expect(nav.querySelector('a').textContent).toBe('Home');
  expect(nav.querySelector('[aria-current]').textContent).toBe('Library');
});

test('keeps ancestor text when its destination is rejected', () => {
  const trail = renderBreadcrumbs({
    breadcrumbs__items: [
      { text: 'Home', url: '/' },
      { text: 'Events', url: 'JaVaScRiPt:alert(1)' },
      { text: 'Workshops', href: '../workshops?type=wood&level=beginner' },
      { text: 'Schedule' },
    ],
  });

  expect(
    [...trail.querySelectorAll('a')].map((link) => link.textContent),
  ).toEqual(['Home', 'Workshops']);
  expect(
    trail.querySelector('li:nth-child(2) span:last-child').textContent,
  ).toBe('Events');
  expect(trail.innerHTML).toContain(
    'href="../workshops?type=wood&amp;level=beginner"',
  );
});
