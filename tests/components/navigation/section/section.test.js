/**
 * @file Verifies Section Navigation's tree, landmark name, and initial markup.
 */

import { createTwigTestRenderer } from '../../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const section = loadTemplate('emulsify-ui-kit:section');

const items = [
  {
    title: 'Visit',
    url: '/visit',
    in_active_trail: true,
    below: [
      {
        title: 'Plan a visit',
        url: '/visit/plan',
        in_active_trail: true,
        children: [
          {
            title: 'Opening hours',
            url: '/visit/plan/hours',
            current: true,
            in_active_trail: true,
            below: [{ title: 'Holiday hours', url: '/holiday-hours' }],
            children: [{ title: 'Group hours', url: '/group-hours' }],
          },
          { title: 'Admission prices', url: '/visit/plan/prices' },
        ],
      },
      {
        title: 'Getting here',
        url: '/visit/travel',
        below: [{ title: 'Parking', url: '/visit/travel/parking' }],
      },
    ],
  },
  {
    title: 'Explore',
    url: '/explore',
    below: [{ title: 'Collections', url: '/explore/collections' }],
  },
];

function render(props = {}) {
  document.body.innerHTML = section.render({
    section__items: items,
    ...props,
  });
  return document.querySelector('nav');
}

test('uses Base lists and shows three levels on the active branch only', () => {
  const nav = render();
  const lists = [...nav.querySelectorAll('ul')];
  expect(nav.classList.contains('base-menu')).toBe(true);
  expect(lists.map((list) => list.getAttribute('role'))).toEqual([
    'list',
    'list',
    'list',
  ]);
  expect(
    [...nav.querySelectorAll('a')].map((link) => link.textContent.trim()),
  ).toEqual([
    'Visit',
    'Plan a visit',
    'Opening hours',
    'Admission prices',
    'Getting here',
    'Explore',
  ]);
  expect(nav.querySelectorAll('.section__item--active-trail')).toHaveLength(3);
  const current = nav.querySelectorAll('[aria-current="page"]');
  expect(current).toHaveLength(1);
  expect(current[0].getAttribute('href')).toBe('/visit/plan/hours');
  expect(nav.querySelectorAll('button')).toHaveLength(1);
});

test('uses an accessible landmark label and shows the links before enhancement', () => {
  const nav = render({
    section__id: 'visit-menu',
    section__toggle_label: 'Visit pages',
  });
  const toggle = nav.querySelector('button');
  expect(nav.getAttribute('aria-label')).toBe('Section navigation');
  expect(toggle.textContent.trim()).toBe('Visit pages');
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
  expect(toggle.hidden).toBe(true);
  expect(toggle.getAttribute('aria-controls')).toBe('visit-menu--panel');
  expect(document.getElementById('visit-menu--panel').hidden).toBe(false);
});

test('labels the landmark with the linked heading and keeps caller attributes', () => {
  const nav = render({
    section__id: 'requested-id',
    section__heading: 'Visit & explore',
    section__heading_url: '/visit',
    section__heading_level: 3,
    section__base_class: 'side-navigation',
    section__attributes: { id: 'my-menu', class: 'placed' },
  });
  const heading = nav.querySelector('h3');
  expect(nav.id).toBe('my-menu');
  expect(nav.classList.contains('placed')).toBe(true);
  expect(nav.classList.contains('js-section')).toBe(true);
  expect(nav.classList.contains('side-navigation')).toBe(true);
  expect(nav.getAttribute('aria-label')).toBeNull();
  expect(nav.getAttribute('aria-labelledby')).toBe('my-menu--heading');
  expect(heading.id).toBe('my-menu--heading');
  expect(heading.textContent.trim()).toBe('Visit & explore');
  expect(heading.querySelector('a').getAttribute('href')).toBe('/visit');
  expect(nav.querySelector('button').getAttribute('aria-controls')).toBe(
    'my-menu--panel',
  );
});

test('uses the default heading level and rejects unsafe landing page URLs', () => {
  const nav = render({
    section__heading: 'Visit the museum',
    section__heading_url: 'javascript:void(0)',
  });
  expect(nav.querySelector('h2').textContent.trim()).toBe('Visit the museum');
  expect(nav.querySelector('h2 a')).toBeNull();
});

test('accepts a caller label and omits an empty landmark', () => {
  expect(
    render({ section__label: 'Visit pages' }).getAttribute('aria-label'),
  ).toBe('Visit pages');
  expect(render({ section__items: [] })).toBeNull();
});
