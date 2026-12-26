/**
 * @file Verifies Main rendering and supported inputs.
 */

import once from '../../../../node_modules/@drupal/once/src/once.js';

import { createTwigTestRenderer } from '../../../helpers/twig.js';

const { jest } = import.meta;
const { loadTemplate } = createTwigTestRenderer();
const main = loadTemplate('emulsify-ui-kit:main');

const items = [
  {
    id: 'visit',
    title: 'Visit',
    url: '/visit',
    below: [
      { id: 'hours', title: 'Opening hours', url: '/hours' },
      {
        id: 'locations',
        title: 'Locations',
        below: [
          { id: 'library', title: 'Main library', url: '/location/library' },
        ],
      },
    ],
  },
  { id: 'browse', title: 'Browse', url: '/browse', current: true },
];

function render(itemsOverride = items, id = 'library-menu') {
  document.body.innerHTML = main.render({
    main__id: id,
    main__items: itemsOverride,
  });
  return document.querySelector('.js-menu');
}

const toggles = (menu) =>
  [...menu.querySelectorAll('.js-menu__toggle')].filter(
    (toggle) => toggle.dataset.menuToggle === 'submenu',
  );
const panelFor = (toggle) =>
  document.getElementById(toggle.getAttribute('aria-controls'));

function key(element, value) {
  const event = new KeyboardEvent('keydown', {
    key: value,
    bubbles: true,
    cancelable: true,
  });
  element.dispatchEvent(event);
  return event;
}

beforeAll(async () => {
  globalThis.Drupal = { behaviors: {} };
  globalThis.once = once;
  await import('../../../../src/components/cta/cta.js');
  await import('../../../../src/components/navigation/base/base.js');
  await import('../../../../src/components/navigation/main/main.js');
});

afterEach(() => {
  Drupal.behaviors.emulsifyMainNav.detach(document, {}, 'unload');
  Drupal.behaviors.emulsifyMenu.detach(document, {}, 'unload');
  Drupal.behaviors.emulsifyCta.detach(document, {}, 'unload');
  document.body.replaceChildren();
});

test('exposes links before behavior attachment and generates stable submenu IDs by item key', () => {
  let menu = render();
  expect(menu.getAttribute('aria-label')).toBe('Main navigation');
  const [toggle, nested] = toggles(menu);
  expect(toggle.hidden).toBe(true);
  expect(toggle.type).toBe('button');
  expect(panelFor(toggle).hidden).toBe(false);
  expect(panelFor(nested).querySelector('a').getAttribute('href')).toBe(
    '/location/library',
  );
  expect(menu.querySelector('[aria-current="page"]').textContent).toBe(
    'Browse',
  );
  const ids = [panelFor(toggle).id, panelFor(nested).id];

  menu = render([...items].reverse());
  expect(toggles(menu).map((button) => panelFor(button).id)).toEqual(ids);
  expect(ids).toEqual([
    'library-menu--key-visit--submenu',
    'library-menu--key-visit--key-locations--submenu',
  ]);
});

test('uses independent native buttons and returns focus from the nearest submenu on Escape', () => {
  const menu = render();
  const [toggle, nested] = toggles(menu);
  Drupal.behaviors.emulsifyMenu.attach(menu);
  Drupal.behaviors.emulsifyMenu.attach(menu);
  Drupal.behaviors.emulsifyCta.attach(menu);

  // Open the compact menu before trying to focus its submenu buttons.
  const root = menu.querySelector(':scope > .js-menu__toggle');
  root.click();
  expect(panelFor(root).hidden).toBe(false);
  expect(toggle.hidden).toBe(false);
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(panelFor(toggle).hidden).toBe(true);
  toggle.focus();
  expect(document.activeElement).toBe(toggle);
  // Native Enter and Space dispatch the same click activation in a browser.
  toggle.click();
  nested.click();
  const leaf = panelFor(nested).querySelector('a');
  leaf.focus();
  expect(document.activeElement).toBe(leaf);
  expect(key(leaf, 'Escape').defaultPrevented).toBe(true);
  expect(document.activeElement).toBe(nested);
  expect(panelFor(nested).hidden).toBe(true);
  expect(panelFor(toggle).hidden).toBe(false);

  expect(key(nested, 'Tab').defaultPrevented).toBe(false);
  key(nested, 'Escape');
  expect(document.activeElement).toBe(toggle);
  expect(panelFor(toggle).hidden).toBe(true);
});

test.each([
  [true, 1200],
  [false, 1200],
  [false, 310],
])(
  'fits the menu and preserves focus with CTA first: %s, initial width: %d',
  (ctaFirst, width) => {
    const menu = render();
    const list = menu.querySelector('.js-menu__root-panel > .js-menu__list');
    const panel = list.parentElement;
    const toggle = menu.querySelector(':scope > .js-menu__toggle');
    const serverHidden = toggle.getAttribute('hidden');
    const oldResizeObserver = globalThis.ResizeObserver;
    let available = width;
    let resize;
    const started = [];

    globalThis.ResizeObserver = class {
      constructor(callback) {
        resize = callback;
      }
      observe(node) {
        started.push(node);
      }
      disconnect() {}
    };
    Object.defineProperty(menu, 'clientWidth', { get: () => available });
    list.getBoundingClientRect = () => ({
      width: menu.dataset.menuMeasuring === 'true' ? 500 : 0,
    });

    try {
      const { emulsifyCta, emulsifyMenu, emulsifyMainNav } = Drupal.behaviors;
      const order = ctaFirst
        ? [emulsifyCta, emulsifyMenu, emulsifyMainNav]
        : [emulsifyMenu, emulsifyMainNav, emulsifyCta];
      for (const behavior of order) {
        if (behavior === emulsifyCta) {
          expect(toggle.getAttribute('hidden')).toBe(serverHidden);
          expect(panel.hidden).toBe(false);
        }
        behavior.attach(menu);
      }
      Drupal.behaviors.emulsifyMainNav.attach(menu);
      expect(started).toEqual([menu]);
      expect(toggle.hidden).toBe(width >= 500);
      expect(panel.hidden).toBe(width < 500);
      available = 1200;
      resize();
      expect(menu.dataset.menuMode).toBe('inline');
      expect(toggle.hidden).toBe(true);
      expect(panel.hidden).toBe(false);

      const [submenu] = toggles(menu);
      submenu.click();
      list.querySelector('a').focus();
      available = 310;
      resize();
      expect(menu.dataset.menuMode).toBe('compact');
      expect(document.activeElement).toBe(toggle);
      expect(toggle.getAttribute('aria-expanded')).toBe('false');
      expect(panel.hidden).toBe(true);
      toggle.click();
      expect(panel.hidden).toBe(false);
      expect(panelFor(submenu).hidden).toBe(false);

      key(toggle, 'Escape');
      expect(panel.hidden).toBe(true);
      expect(panelFor(submenu).hidden).toBe(true);
      available = 600;
      resize();
      expect(toggle.hidden).toBe(true);
      expect(panel.hidden).toBe(false);
      expect(document.activeElement).toBe(list.querySelector('a'));
      expect(menu.hasAttribute('data-menu-measuring')).toBe(false);

      for (const behavior of order) behavior.detach(menu, {}, 'unload');
      expect(toggle.getAttribute('hidden')).toBe(serverHidden);
      expect(toggle.getAttribute('aria-expanded')).toBe('true');
      expect(panel.hidden).toBe(false);
    } finally {
      globalThis.ResizeObserver = oldResizeObserver;
    }
  },
);

const siblings = [
  {
    ...items[0],
    below: [
      ...items[0].below,
      { id: 'places', title: 'Other places', below: [items[1]] },
    ],
  },
  { id: 'services', title: 'Services', below: [items[1]] },
];

function setInline(menu) {
  const root = menu.querySelector('[data-menu-toggle=root]');
  root.hidden = true;
  root.dispatchEvent(
    new CustomEvent('emulsify:set-expanded', { detail: { expanded: true } }),
  );
  menu.dataset.menuMode = 'inline';
}

test('inline replaces siblings at each level and resets the outgoing branch', () => {
  const menu = render(siblings);
  const [visit, locations, places, services] = toggles(menu);
  Drupal.behaviors.emulsifyCta.attach(menu);
  Drupal.behaviors.emulsifyMenu.attach(menu);
  setInline(menu);
  visit.click();
  locations.click();
  places.click();
  expect(locations.getAttribute('aria-expanded')).toBe('false');
  expect(panelFor(locations).hidden).toBe(true);
  expect(panelFor(places).hidden).toBe(false);
  expect(panelFor(visit).hidden).toBe(false);

  const finish = jest.fn();
  panelFor(visit).getAnimations = () => [
    { transitionProperty: 'opacity', finish },
  ];
  services.click();
  expect(finish).toHaveBeenCalledTimes(1);
  expect(panelFor(services).hidden).toBe(false);
  for (const toggle of [visit, locations, places]) {
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(panelFor(toggle).hidden).toBe(true);
  }
});

test('compact branches stay independent until inline mode resumes', async () => {
  const menu = render(siblings);
  menu.dataset.menuMode = 'compact';
  const [visit, , , services] = toggles(menu);
  Drupal.behaviors.emulsifyCta.attach(menu);
  Drupal.behaviors.emulsifyMenu.attach(menu);
  menu.querySelector('[data-menu-toggle=root]').click();
  visit.click();
  services.click();
  const link = panelFor(services).querySelector('a');
  link.focus();
  document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
  expect(panelFor(visit).hidden).toBe(false);
  expect(panelFor(services).hidden).toBe(false);
  setInline(menu);
  await Promise.resolve();
  expect(panelFor(visit).hidden).toBe(true);
  expect(panelFor(services).hidden).toBe(false);
  expect(document.activeElement).toBe(link);
});

test('a project menu without the opt-in only dismisses on a real focus change', () => {
  const menu = render(siblings);
  menu.removeAttribute('data-menu-exclusive');
  Drupal.behaviors.emulsifyMenu.attach(menu);
  Drupal.behaviors.emulsifyCta.attach(menu);
  setInline(menu);
  const [first, , , last] = toggles(menu);
  first.click();
  last.click();
  last.focus();
  document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
  expect(panelFor(first).hidden).toBe(false);
  expect(panelFor(last).hidden).toBe(false);

  const outside = document.createElement('button');
  document.body.append(outside);
  outside.focus();
  expect(panelFor(first).hidden).toBe(true);
  expect(panelFor(last).hidden).toBe(true);
  expect(document.activeElement).toBe(outside);
});

test('shares the outside listener until the last close or unload and reattaches once', () => {
  const first = render();
  document.body.insertAdjacentHTML(
    'beforeend',
    main.render({ main__id: 'second', main__items: items }),
  );
  const second = first.nextElementSibling;
  const [a] = toggles(first);
  const [b] = toggles(second);
  const { emulsifyMenu, emulsifyCta } = Drupal.behaviors;
  const add = jest.spyOn(document, 'addEventListener');
  const remove = jest.spyOn(document, 'removeEventListener');
  const presses = (spy) =>
    spy.mock.calls.filter(([type]) => type === 'pointerdown');
  try {
    emulsifyMenu.attach(document);
    emulsifyCta.attach(document);
    setInline(first);
    setInline(second);
    expect(presses(add)).toHaveLength(0);
    a.click();
    b.click();
    expect(presses(add)).toHaveLength(1);
    b.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(panelFor(a).hidden).toBe(true);
    expect(panelFor(b).hidden).toBe(false);
    expect(presses(remove)).toHaveLength(0);
    emulsifyMenu.detach(second, {}, 'unload');
    expect(presses(remove)).toEqual(presses(add));
    emulsifyMenu.attach(second);
    emulsifyMenu.attach(second);
    expect(presses(add)).toHaveLength(2);
    b.focus();
    const event = new Event('pointerdown', { bubbles: true, cancelable: true });
    document.body.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(b);
    expect(b.getAttribute('aria-expanded')).toBe('false');
    expect(presses(remove)).toEqual(presses(add));
  } finally {
    add.mockRestore();
    remove.mockRestore();
  }
});

test('only opted-in top items get a mega panel with an escaped introduction', () => {
  expect(render().querySelector('[data-menu-mega]')).toBeNull();
  document.body.innerHTML = main.render({
    main__submenu_layout: 'mega',
    main__items: [
      { ...items[0], description: 'Plan <b>today</b>' },
      { ...items[0], id: 'short', submenu_layout: 'dropdown' },
      { ...items[0], id: 'group', url: 'javascript:alert(1)' },
    ],
  });
  const panels = document.querySelectorAll('[data-menu-mega]');
  expect(panels).toHaveLength(2);
  const [visit, group] = panels;
  expect(visit.firstElementChild.querySelector('a').getAttribute('href')).toBe(
    '/visit',
  );
  expect(visit.querySelector('p').textContent).toBe('Plan <b>today</b>');
  expect(group.firstElementChild.querySelector('a')).toBeNull();
  expect(group.firstElementChild.textContent.trim()).toBe('Visit');
  expect(visit.querySelector(':scope > ul ul a').getAttribute('href')).toBe(
    '/location/library',
  );
  expect(visit.querySelector(':scope > ul ul').hidden).toBe(false);
  expect(document.querySelector('[role="menu"]')).toBeNull();
});
