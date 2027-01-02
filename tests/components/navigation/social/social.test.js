/**
 * @file Verifies Social rendering and supported inputs.
 */

import { createTwigTestRenderer } from '../../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:social');

function render(props) {
  document.body.innerHTML = template.render(props);
  return document.body.firstElementChild;
}

test('renders native links with visually hidden names and decorative icons', () => {
  const nav = render({
    social__label: 'Library profiles',
    social__modifiers: ['footer'],
    social__items: [
      { title: 'Photo gallery', icon: 'instagram', url: '/photos' },
    ],
  });
  const link = nav.querySelector('li a');

  expect(nav.matches('nav.base-menu')).toBe(true);
  expect(
    nav.querySelector(
      ':scope > ul.social-nav__menu-list.base-menu__list[role="list"]',
    ),
  ).not.toBeNull();
  expect(nav.getAttribute('aria-label')).toBe('Library profiles');
  expect(nav.classList.contains('social-nav--footer')).toBe(true);
  expect(link.getAttribute('href')).toBe('/photos');
  expect(link.querySelector('.visually-hidden').textContent.trim()).toBe(
    'Photo gallery',
  );
  expect(link.querySelector('svg').getAttribute('aria-hidden')).toBe('true');
  expect(link.querySelector('svg').getAttribute('focusable')).toBe('false');
});

test('keeps the name visible when an icon is unavailable', () => {
  const nav = render({
    social__items: [
      { text: 'Community forum', href: '/forum', icon: 'not-found' },
    ],
  });

  expect(nav.querySelector('a').textContent.trim()).toBe('Community forum');
  expect(nav.querySelector('a .visually-hidden')).toBeNull();
});

test('renders an item with an empty URL as visible text', () => {
  const nav = render({
    social__items: [{ title: 'Photo gallery', icon: 'instagram', url: '' }],
  });

  expect(nav.querySelector('li a')).toBeNull();
  expect(nav.querySelector('li').textContent.trim()).toBe('Photo gallery');
});

test('omits unnamed links and an empty navigation landmark', () => {
  expect(
    render({ social__items: [{ url: '/photos', icon: 'instagram' }] }),
  ).toBeNull();
});

test('passes supplied list items to Base and keeps the caller landmark attributes', () => {
  const nav = render({
    social__attributes: { id: 'profiles', class: 'custom' },
    social__items: [
      { title: 'Photo gallery', icon: 'instagram', url: '/photos' },
    ],
    social__items_content: '<li><a href="/community">Community</a></li>',
  });

  expect(nav.matches('nav#profiles.custom.base-menu')).toBe(true);
  expect(nav.querySelectorAll('ul > li')).toHaveLength(1);
  expect(nav.querySelector('ul > li > a').getAttribute('href')).toBe(
    '/community',
  );
});
