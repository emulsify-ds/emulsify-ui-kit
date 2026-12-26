/**
 * @file Verifies the Jump Menu landmark and its server-rendered links.
 */

import { createTwigTestRenderer } from '../../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:jump-menu');

const items = [
  { title: 'Overview', url: '#overview', level: 2 },
  { title: 'Eligibility', url: '#eligibility', level: 3 },
  { title: 'How to apply', url: '#how-to-apply', level: 2 },
];

function render(props = {}) {
  document.body.innerHTML = template.render(props);
  return document.querySelector('nav');
}

test('renders a named Base landmark with level 3 links nested under level 2', () => {
  const nav = render({
    jump_menu__id: 'application',
    jump_menu__heading: 'Application <guide>',
    jump_menu__heading_level: 4,
    jump_menu__items: items,
  });
  const heading = nav.querySelector('h4');
  const list = nav.querySelector('.js-jump-menu__list');
  const nested = list.querySelector('ul');

  expect(nav.id).toBe('application');
  expect(nav.classList.contains('base-menu')).toBe(true);
  expect(nav.classList.contains('js-jump-menu')).toBe(true);
  expect(nav.getAttribute('aria-labelledby')).toBe('application--heading');
  expect(nav.dataset.jumpMenuLayout).toBe('list');
  expect(nav.querySelector('.js-menu__scroller')).toBeNull();
  expect(nav.dataset.jumpMenuSticky).toBeUndefined();
  expect(nav.dataset.jumpMenuWidth).toBeUndefined();
  expect(heading.id).toBe('application--heading');
  expect(heading.textContent.trim()).toBe('Application <guide>');
  expect(nav.hidden).toBe(false);
  expect(list.children).toHaveLength(2);
  expect(list.getAttribute('role')).toBe('list');
  expect(nested.getAttribute('role')).toBe('list');
  expect(nested.closest('li')).toBe(list.firstElementChild);
  expect([...list.querySelectorAll('a')].map((link) => link.hash)).toEqual([
    '#overview',
    '#eligibility',
    '#how-to-apply',
  ]);
});

test.each(['headings', 'sections'])(
  'renders a named bar with only top-level authored %s links',
  (targets) => {
    const nav = render({
      jump_menu__items: items,
      jump_menu__layout: 'bar',
      jump_menu__targets: targets,
      jump_menu__levels: 'h2-h3',
    });
    const list = nav.querySelector('.js-jump-menu__list');

    expect(nav.hidden).toBe(false);
    expect(nav.getAttribute('aria-labelledby')).toBe('jump-menu--heading');
    expect(nav.dataset.jumpMenuLayout).toBe('bar');
    expect(nav.dataset.jumpMenuLevels).toBe('h2');
    expect(nav.dataset.jumpMenuSticky).toBe('true');
    expect(nav.dataset.jumpMenuWidth).toBe('wide');
    expect(nav.dataset.menuScrollStart).toBe('start');
    expect(list.parentElement.matches('.js-menu__scroller')).toBe(true);
    expect(nav.querySelectorAll('.js-menu__scroll[hidden]')).toHaveLength(2);
    expect(list.querySelector('ul')).toBeNull();
    expect([...list.querySelectorAll('a')].map((link) => link.hash)).toEqual([
      '#overview',
      '#how-to-apply',
    ]);
  },
);

test('passes the bar width and preserves a sticky opt-out', () => {
  const nav = render({
    jump_menu__items: items,
    jump_menu__layout: 'bar',
    jump_menu__sticky: false,
    jump_menu__width: 'narrow',
  });

  expect(nav.dataset.jumpMenuSticky).toBe('false');
  expect(nav.dataset.jumpMenuWidth).toBe('narrow');
});

test('renders authored section links without levels and keeps an explicit nested link', () => {
  const nav = render({
    jump_menu__targets: 'sections',
    jump_menu__section_selector: '.guide-part',
    jump_menu__items: [
      { title: 'Before you start', url: '#before' },
      { title: 'Gather documents', url: '#documents', level: 3 },
      { title: 'Apply online', url: '#apply' },
    ],
  });
  const list = nav.querySelector('.js-jump-menu__list');

  expect(nav.hidden).toBe(false);
  expect(nav.dataset.jumpMenuGenerate).toBeUndefined();
  expect(nav.dataset.jumpMenuTargets).toBe('sections');
  expect(nav.dataset.jumpMenuSectionSelector).toBe('.guide-part');
  expect(list.children).toHaveLength(2);
  expect(list.firstElementChild.querySelector(':scope > ul a').hash).toBe(
    '#documents',
  );
  expect(list.lastElementChild.querySelector('a').hash).toBe('#apply');
});

test('renders an initially hidden section scan with an independent layout', () => {
  const nav = render({
    jump_menu__targets: 'sections',
    jump_menu__layout: 'bar',
  });

  expect(nav.hidden).toBe(true);
  expect(nav.dataset.jumpMenuGenerate).toBe('true');
  expect(nav.dataset.jumpMenuTargets).toBe('sections');
  expect(nav.dataset.jumpMenuSectionSelector).toBe('[data-jump-menu-label]');
  expect(nav.dataset.jumpMenuLayout).toBe('bar');
  expect(nav.dataset.jumpMenuLevels).toBe('h2');
  expect(nav.dataset.jumpMenuReady).toBeUndefined();
  expect(nav.querySelector('.js-jump-menu__list').children).toHaveLength(0);
});

test('hides a server list that falls below the minimum after filtering', () => {
  const nav = render({
    jump_menu__items: items,
    jump_menu__levels: 'h2',
    jump_menu__min_items: 3,
  });

  expect(nav.hidden).toBe(true);
  expect(nav.dataset.jumpMenuGenerate).toBeUndefined();
  expect([...nav.querySelectorAll('a')].map((link) => link.hash)).toEqual([
    '#overview',
    '#how-to-apply',
  ]);
});

test('rejects invalid links and preserves a leading level 3 link', () => {
  const nav = render({
    jump_menu__items: [
      { title: 'Requirements', url: '#requirements', level: 3 },
      { title: 'Invalid scheme', url: 'javascript:void(0)', level: 2 },
      { title: 'Another path', url: '/apply#overview', level: 2 },
      { title: 'Empty fragment', url: '#', level: 2 },
      { title: 'Fragment with spaces', url: '#with space', level: 2 },
      { title: 'Unsupported level', url: '#unsupported', level: 4 },
      { title: 'Application', url: '#application', level: 2 },
    ],
  });

  const list = nav.querySelector('.js-jump-menu__list');
  expect(nav.hidden).toBe(false);
  expect(list.children).toHaveLength(2);
  expect([...list.querySelectorAll('a')].map((link) => link.hash)).toEqual([
    '#requirements',
    '#application',
  ]);
});

test('starts an empty list hidden and keeps caller attributes and behavior hooks', () => {
  const nav = render({
    jump_menu__base_class: 'article-outline',
    jump_menu__attributes: {
      id: 'outline',
      class: 'placement',
      'data-example': 'value',
    },
  });

  expect(nav.id).toBe('outline');
  expect(nav.getAttribute('aria-labelledby')).toBe('outline--heading');
  expect(nav.querySelector('h2').textContent.trim()).toBe('On this page');
  expect(nav.classList.contains('placement')).toBe(true);
  expect(nav.classList.contains('article-outline')).toBe(true);
  expect(nav.classList.contains('js-jump-menu')).toBe(true);
  expect(nav.dataset.example).toBe('value');
  expect(nav.hidden).toBe(true);
  expect(nav.dataset.jumpMenuGenerate).toBe('true');
  expect(nav.dataset.jumpMenuSource).toBe('main');
  expect(nav.dataset.jumpMenuTargets).toBe('headings');
  expect(nav.dataset.jumpMenuSectionSelector).toBeUndefined();
  expect(nav.dataset.jumpMenuLevels).toBe('h2-h3');
  expect(nav.dataset.jumpMenuMinItems).toBe('2');
  expect(nav.dataset.jumpMenuReady).toBeUndefined();
  expect(nav.querySelector('.js-jump-menu__list').children).toHaveLength(0);
});
