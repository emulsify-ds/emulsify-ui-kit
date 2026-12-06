/**
 * @file Verifies the In-Page Navigation landmark and its server-rendered links.
 */

import { createTwigTestRenderer } from '../../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:in-page');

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
    in_page__id: 'application',
    in_page__heading: 'Application <guide>',
    in_page__heading_level: 4,
    in_page__items: items,
  });
  const heading = nav.querySelector('h4');
  const list = nav.querySelector('.js-in-page__list');
  const nested = list.querySelector('ul');

  expect(nav.id).toBe('application');
  expect(nav.classList.contains('base-menu')).toBe(true);
  expect(nav.classList.contains('js-in-page')).toBe(true);
  expect(nav.getAttribute('aria-labelledby')).toBe('application--heading');
  expect(nav.dataset.inPageLayout).toBe('vertical');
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

test('keeps the landmark and nested links unchanged in the horizontal layout', () => {
  const vertical = render({ in_page__items: items });
  const horizontal = render({
    in_page__items: items,
    in_page__layout: 'horizontal',
  });

  expect(horizontal.dataset.inPageLayout).toBe('horizontal');
  expect(horizontal.getAttribute('aria-labelledby')).toBe(
    vertical.getAttribute('aria-labelledby'),
  );
  expect(horizontal.innerHTML).toBe(vertical.innerHTML);
});

test('hides a server list that falls below the minimum after filtering', () => {
  const nav = render({
    in_page__items: items,
    in_page__levels: 'h2',
    in_page__min_items: 3,
  });

  expect(nav.hidden).toBe(true);
  expect(nav.dataset.inPageGenerate).toBeUndefined();
  expect([...nav.querySelectorAll('a')].map((link) => link.hash)).toEqual([
    '#overview',
    '#how-to-apply',
  ]);
});

test('rejects invalid links and preserves a leading level 3 link', () => {
  const nav = render({
    in_page__items: [
      { title: 'Requirements', url: '#requirements', level: 3 },
      { title: 'Invalid scheme', url: 'javascript:void(0)', level: 2 },
      { title: 'Another path', url: '/apply#overview', level: 2 },
      { title: 'Empty fragment', url: '#', level: 2 },
      { title: 'Fragment with spaces', url: '#with space', level: 2 },
      { title: 'Unsupported level', url: '#unsupported', level: 4 },
      { title: 'Application', url: '#application', level: 2 },
    ],
  });

  const list = nav.querySelector('.js-in-page__list');
  expect(nav.hidden).toBe(false);
  expect(list.children).toHaveLength(2);
  expect([...list.querySelectorAll('a')].map((link) => link.hash)).toEqual([
    '#requirements',
    '#application',
  ]);
});

test('starts an empty list hidden and keeps caller attributes and behavior hooks', () => {
  const nav = render({
    in_page__base_class: 'article-outline',
    in_page__attributes: {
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
  expect(nav.classList.contains('js-in-page')).toBe(true);
  expect(nav.dataset.example).toBe('value');
  expect(nav.hidden).toBe(true);
  expect(nav.dataset.inPageGenerate).toBe('true');
  expect(nav.dataset.inPageSource).toBe('main');
  expect(nav.dataset.inPageLevels).toBe('h2-h3');
  expect(nav.dataset.inPageMinItems).toBe('2');
  expect(nav.dataset.inPageReady).toBeUndefined();
  expect(nav.querySelector('.js-in-page__list').children).toHaveLength(0);
});
