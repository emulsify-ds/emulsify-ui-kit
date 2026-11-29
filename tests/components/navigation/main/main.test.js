/**
 * @file Verifies Main rendering and supported inputs.
 */

import once from '../../../../node_modules/@drupal/once/src/once.js';

import { createTwigTestRenderer } from '../../../helpers/twig.js';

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
  await import('../../../../src/components/navigation/base/menu-toggle/menu-toggle.js');
  await import('../../../../src/components/navigation/main/main.js');
});

afterEach(() => {
  Drupal.behaviors.emulsifyMainNav.detach(document, {}, 'unload');
  Drupal.behaviors.emulsifyMenu.detach(document, {}, 'unload');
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

  expect(toggle.hidden).toBe(false);
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(panelFor(toggle).hidden).toBe(true);
  toggle.focus();
  // Native Enter and Space dispatch the same click activation in a browser.
  toggle.click();
  nested.click();
  const leaf = panelFor(nested).querySelector('a');
  leaf.focus();
  expect(key(leaf, 'Escape').defaultPrevented).toBe(true);
  expect(document.activeElement).toBe(nested);
  expect(panelFor(nested).hidden).toBe(true);
  expect(panelFor(toggle).hidden).toBe(false);

  expect(key(nested, 'Tab').defaultPrevented).toBe(false);
  key(nested, 'Escape');
  expect(document.activeElement).toBe(toggle);
  expect(panelFor(toggle).hidden).toBe(true);
});

test('compacts only when inline links exceed available width and preserves operable focus across changes', () => {
  const menu = render();
  const list = menu.querySelector('.js-menu__root-panel > .js-menu__list');
  const panel = list.parentElement;
  const toggle = menu.querySelector(':scope > .js-menu__toggle');
  const oldResizeObserver = globalThis.ResizeObserver;
  let available = 1200;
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
    Drupal.behaviors.emulsifyMenu.attach(menu);
    Drupal.behaviors.emulsifyMainNav.attach(menu);
    Drupal.behaviors.emulsifyMainNav.attach(menu);
    expect(started).toEqual([menu]);
    expect(menu.dataset.menuMode).toBe('inline');
    expect(toggle.hidden).toBe(true);
    expect(panel.hidden).toBe(false);

    list.querySelector('a').focus();
    available = 310;
    resize();
    expect(menu.dataset.menuMode).toBe('compact');
    expect(document.activeElement).toBe(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(panel.hidden).toBe(true);
    toggle.click();
    expect(panel.hidden).toBe(false);

    key(toggle, 'Escape');
    expect(panel.hidden).toBe(true);
    available = 600;
    resize();
    expect(toggle.hidden).toBe(true);
    expect(panel.hidden).toBe(false);
    expect(document.activeElement).toBe(list.querySelector('a'));
    expect(menu.hasAttribute('data-menu-measuring')).toBe(false);
  } finally {
    globalThis.ResizeObserver = oldResizeObserver;
  }
});
