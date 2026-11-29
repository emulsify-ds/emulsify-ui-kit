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

  expect(nav.tagName).toBe('NAV');
  expect(nav.getAttribute('aria-label')).toBe('Library profiles');
  expect(nav.classList.contains('social-nav--footer')).toBe(true);
  expect(link.getAttribute('href')).toBe('/photos');
  expect(link.querySelector('.visually-hidden').textContent.trim()).toBe(
    'Photo gallery',
  );
  expect(link.querySelector('svg').getAttribute('aria-hidden')).toBe('true');
  expect(link.querySelector('svg').getAttribute('focusable')).toBe('false');
});

test('keeps the name visible when an icon is unavailable and accepts legacy items', () => {
  const nav = render({
    items: [{ text: 'Community forum', href: '/forum', icon: 'not-found' }],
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
