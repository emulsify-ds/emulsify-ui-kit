/**
 * @file Verifies Base rendering and supported inputs.
 */

import once from '../../../../node_modules/@drupal/once/src/once.js';

import { createTwigTestRenderer } from '../../../helpers/twig.js';

const { compileTemplate, loadTemplate } = createTwigTestRenderer();
const base = loadTemplate('emulsify-ui-kit:base');

const items = [
  { id: 'browse', title: 'Browse', url: '/browse', current: true },
  {
    id: 'visit',
    title: 'Plan a visit',
    url: '',
    children: [{ id: 'hours', title: 'Opening hours', url: '/hours' }],
  },
];
const panelFor = (toggle) =>
  document.getElementById(toggle.getAttribute('aria-controls'));

function render() {
  document.body.innerHTML = base.render({
    base__id: 'information',
    base__label: 'Visitor information',
    base__base_class: 'visitor-menu',
    base__collapse_menu: true,
    base__toggle_label: 'All visitor information',
    base__collapse_submenus: true,
    base__list_type: 'ol',
    base__items: items,
    base__attributes: { class: 'contextual-region', 'data-example': 'visits' },
  });
  return document.querySelector('nav');
}

beforeAll(async () => {
  globalThis.Drupal = { behaviors: {} };
  globalThis.once = once;
  await import('../../../../src/components/cta/cta.js');
  await import('../../../../src/components/navigation/base/base.js');
});

afterEach(() => {
  Drupal.behaviors.emulsifyMenu.detach(document, {}, 'unload');
  Drupal.behaviors.emulsifyCta.detach(document, {}, 'unload');
  document.body.replaceChildren();
});

test('renders a named native list with stable disclosure relationships before enhancement', () => {
  const menu = render();
  const rootToggle = menu.querySelector('[data-menu-toggle="root"]');
  const submenuToggle = menu.querySelector('[data-menu-toggle="submenu"]');
  const rootPanel = panelFor(rootToggle);
  const submenu = panelFor(submenuToggle);

  expect(menu.getAttribute('aria-label')).toBe('Visitor information');
  expect(menu.classList.contains('contextual-region')).toBe(true);
  expect(menu.dataset.example).toBe('visits');
  expect(rootPanel.id).toBe('information--panel');
  expect(rootPanel.firstElementChild.tagName).toBe('OL');
  expect(rootPanel.firstElementChild.getAttribute('role')).toBe('list');
  expect(menu.querySelector('[aria-current="page"]').textContent).toBe(
    'Browse',
  );
  expect(submenu.id).toBe('information--key-visit--submenu');
  expect(submenu.tagName).toBe('UL');
  expect(submenu.getAttribute('role')).toBe('list');
  expect(submenu.querySelector('a').getAttribute('href')).toBe('/hours');
  expect(
    submenuToggle.closest('li').querySelector('.js-menu__fallback-label')
      .textContent,
  ).toBe('Plan a visit');
  expect(rootToggle.hidden).toBe(true);
  expect(submenuToggle.hidden).toBe(true);
  expect(rootPanel.hidden).toBe(false);
  expect(submenu.hidden).toBe(false);
});

test('renders a landmark with caller-supplied items, list attributes, and optional slots', () => {
  const template = compileTemplate(`
    {% set prefix %}<h2 id="resources-heading">Resources</h2>{% endset %}
    {% set suffix %}<p>Find more resources at the library.</p>{% endset %}
    {% set custom_items %}<li>Resource link</li>{% endset %}
    {{ include('emulsify-ui-kit:base', {
      base__label: 'Unused fallback',
      base__base_class: 'resources',
      base__attributes: { 'aria-labelledby': 'resources-heading' },
      base__list_attributes: { class: ['resources__list'], 'data-example': 'resources' },
      base__items: items,
      base__items_content: custom_items,
      base__prefix_content: prefix,
      base__suffix_content: suffix,
    }, with_context: false) }}
  `);
  document.body.innerHTML = template.render({ items });
  const nav = document.querySelector('nav');
  const [heading, list, suffix] = nav.children;
  expect(nav.getAttribute('aria-labelledby')).toBe(heading.id);
  expect(nav.hasAttribute('aria-label')).toBe(false);
  expect(nav.hasAttribute('id')).toBe(false);
  expect(nav.querySelector('.js-menu__root-panel')).toBeNull();
  expect(nav.querySelector('.js-menu__toggle')).toBeNull();
  expect(nav.querySelector('.js-menu__scroller')).toBeNull();
  expect(nav.hasAttribute('data-menu-scroll-start')).toBe(false);
  expect(list.matches('ul[role="list"].resources__list.base-menu__list')).toBe(
    true,
  );
  expect(list.dataset.example).toBe('resources');
  expect(list.children).toHaveLength(1);
  expect(list.firstElementChild.textContent).toBe('Resource link');
  expect(suffix.textContent).toBe('Find more resources at the library.');
});

test('identifies an unlinked current page and keeps the active trail', () => {
  document.body.innerHTML = base.render({
    base__items: [
      { title: 'Current page', current: true, in_active_trail: true },
    ],
  });
  const nav = document.querySelector('nav');
  expect(nav.getAttribute('aria-label')).toBe('Navigation');
  expect(
    nav.querySelector('.menu__item--active-trail span[aria-current="page"]')
      .textContent,
  ).toBe('Current page');
});

test('wraps an opted-in ordered list with translated controls for inline scrolling', () => {
  document.body.innerHTML = base.render({
    base__items: [{ title: 'Browse', url: '/browse' }],
    base__base_class: 'visitor-menu',
    base__list_type: 'ol',
    base__list_attributes: { class: ['trail'] },
    base__scroll_overflow: true,
    base__scroll_start: 'end',
    base__scroll_previous_label: 'Earlier pages',
    base__scroll_next_label: 'Later pages',
    base__prefix_content: 'Before',
    base__suffix_content: 'After',
  });

  const nav = document.querySelector('nav');
  expect(nav.dataset.menuScrollStart).toBe('end');
  expect(nav.hasAttribute('data-menu-scroll-state')).toBe(false);
  const area = nav.querySelector(':scope > .visitor-menu__scroll-area');
  const [previous, scroller, next] = area.children;
  expect(scroller.matches('.visitor-menu__scroller.js-menu__scroller')).toBe(
    true,
  );
  expect(scroller.firstElementChild.matches('ol.trail[role="list"]')).toBe(
    true,
  );
  expect(scroller.querySelector('a').getAttribute('href')).toBe('/browse');
  expect(nav.textContent.trim()).toMatch(/^Before[\s\S]+After$/u);

  for (const [button, direction, label] of [
    [previous, 'previous', 'Earlier pages'],
    [next, 'next', 'Later pages'],
  ]) {
    expect(button.matches('button[type="button"].js-menu__scroll')).toBe(true);
    expect(button.dataset.menuScroll).toBe(direction);
    expect(button.disabled).toBe(true);
    expect(button.hidden).toBe(true);
    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(button.querySelector('.cta__label').textContent).toBe(label);
    expect(button.querySelector('svg').getAttribute('aria-hidden')).toBe(
      'true',
    );
  }
});

test('defaults a scrolling row to inline start with English button labels', () => {
  document.body.innerHTML = base.render({
    base__items: [{ title: 'Browse', url: '/browse' }],
    base__scroll_overflow: true,
  });

  const nav = document.querySelector('nav');
  expect(nav.dataset.menuScrollStart).toBe('start');
  const labels = [...nav.querySelectorAll('.js-menu__scroll .cta__label')].map(
    (label) => label.textContent,
  );
  expect(labels).toEqual(['Show previous menu items', 'Show next menu items']);
});

test.each([true, false])(
  'isolates root and submenu state and restores the fallback with CTA first: %s',
  (ctaFirst) => {
    const menu = render();
    const rootToggle = menu.querySelector('[data-menu-toggle="root"]');
    const submenuToggle = menu.querySelector('[data-menu-toggle="submenu"]');
    const rootPanel = panelFor(rootToggle);
    const submenu = panelFor(submenuToggle);
    const fallbackLabel = menu.querySelector('.js-menu__fallback-label');
    const behavior = Drupal.behaviors.emulsifyMenu;
    const cta = Drupal.behaviors.emulsifyCta;

    const order = ctaFirst ? [cta, behavior] : [behavior, cta];
    for (const instance of order) {
      instance.attach(menu);
      instance.attach(menu);
    }
    expect(rootToggle.hidden).toBe(false);
    expect(rootToggle.getAttribute('aria-expanded')).toBe('false');
    expect(rootPanel.hidden).toBe(true);
    expect(fallbackLabel.hidden).toBe(true);

    rootToggle.click();
    submenuToggle.click();
    expect(rootToggle.getAttribute('aria-expanded')).toBe('true');
    expect(submenuToggle.getAttribute('aria-expanded')).toBe('true');
    expect(rootPanel.hidden).toBe(false);
    expect(submenu.hidden).toBe(false);

    const childLink = submenu.querySelector('a');
    childLink.focus();
    const escape = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });
    childLink.dispatchEvent(escape);
    expect(escape.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(submenuToggle);
    expect(submenu.hidden).toBe(true);
    expect(rootPanel.hidden).toBe(false);

    submenuToggle.click();
    rootToggle.click();
    expect(rootPanel.hidden).toBe(true);
    expect(submenu.hidden).toBe(true);
    rootToggle.click();
    expect(rootPanel.hidden).toBe(false);
    expect(submenu.hidden).toBe(true);

    const outside = document.createElement('button');
    document.body.append(outside);
    rootToggle.focus();
    outside.focus();
    expect(rootPanel.hidden).toBe(true);

    for (const instance of order) instance.detach(menu, {}, 'unload');
    expect(rootToggle.hidden).toBe(true);
    expect(submenuToggle.hidden).toBe(true);
    expect(fallbackLabel.hidden).toBe(false);
    expect(rootPanel.hidden).toBe(false);
    expect(submenu.hidden).toBe(false);
  },
);
