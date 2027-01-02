/**
 * @file Verifies Link Group rendering and supported inputs.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:link-group');

function render(props) {
  document.body.innerHTML = template.render(props);
  return document.body.firstElementChild;
}

test('renders button-styled navigation links in one list without a landmark by default', () => {
  const container = render({
    link_group__nav_label: ' ',
    link_group__items: [
      { label: 'Opening hours', url: '/hours' },
      {
        label: 'Follow us',
        url: '/social',
        icon: 'linkedin',
        icon_label: 'on LinkedIn',
      },
    ],
  });

  expect(container.querySelector('nav, button, .base-menu')).toBeNull();
  const list = container.querySelector('ul');
  expect([...list.children].map((child) => child.tagName)).toEqual([
    'LI',
    'LI',
  ]);
  const links = list.querySelectorAll('li > a');
  expect([...links].map((link) => link.getAttribute('href'))).toEqual([
    '/hours',
    '/social',
  ]);
  expect(links[0].getAttribute('aria-label')).toBeNull();
  expect(links[1].getAttribute('aria-label')).toBe('Follow us on LinkedIn');
  expect(links[1].querySelector('svg').getAttribute('aria-hidden')).toBe(
    'true',
  );
  expect(links[1].dataset.ctaVariant).toBe('primary');
});

test('labels a navigation landmark and forwards the shared container and wrapper props', () => {
  const container = render({
    link_group__heading: 'Library visit',
    link_group__heading_level: 3,
    link_group__display: 'boxes',
    link_group__nav_label: ' Library resources ',
    link_group__width: 'wide',
    link_group__alignment: 'right',
    link_group__colorway: 'cast-iron',
    link_group__colorway__variation: 'dark',
    link_group__show_background: true,
    link_group__spacing: 'half',
    link_group__id: 'visit',
    link_group__container__modifiers: ['resources'],
    link_group__blockname: 'library',
    link_group__additional_classes: ['related'],
    link_group__attributes: { class: ['resources'], 'data-test': 'links' },
    link_group__items: [
      { label: 'Opening hours', url: '/hours', icon_label: 'ignored' },
    ],
  });

  expect(container.id).toBe('section-visit');
  expect(container.matches('.container--resources')).toBe(true);
  expect(container.classList.contains('resources')).toBe(true);
  expect(container.dataset.test).toBe('links');
  expect(container.dataset).toMatchObject({
    componentWidth: 'wide',
    componentAlignment: 'right',
    componentColorway: 'cast-iron dark',
    componentBg: 'true',
    componentSpacing: 'half',
    linkGroupDisplay: 'boxes',
  });
  expect(container.querySelector('h3').textContent).toBe('Library visit');
  const nav = container.querySelector(
    'nav.library__link-group.link-group.related.base-menu',
  );
  expect(nav.getAttribute('aria-label')).toBe('Library resources');
  const link = nav.querySelector(
    ':scope > ul.link-group__list.base-menu__list[role="list"] > li > a',
  );
  expect(link.dataset.ctaVariant).toBe('clean');
  expect(link.getAttribute('aria-label')).toBeNull();
  expect(link.lastElementChild.matches('svg[aria-hidden="true"]')).toBe(true);
});

test.each(['', 'Library resources'])(
  'uses supplied list items with the landmark name "%s"',
  (label) => {
    const container = render({
      link_group__nav_label: label,
      link_group__items: [{ label: 'Opening hours', url: '/hours' }],
      link_group__items_content: '<li><a href="/workshops">Workshops</a></li>',
    });

    expect(container.querySelectorAll('ul > li')).toHaveLength(1);
    expect(container.querySelector('ul > li > a').getAttribute('href')).toBe(
      '/workshops',
    );
  },
);

test('omits empty list and navigation markup when no links have a label and destination', () => {
  expect(
    render({
      link_group__nav_label: 'Library resources',
      link_group__items: [
        { label: 'No URL', url: ' ' },
        { label: ' ', url: '/missing-label' },
      ],
    }),
  ).toBeNull();
});
