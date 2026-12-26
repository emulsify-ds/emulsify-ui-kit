/**
 * @file Checks floating Main panels against viewport and item coordinates.
 */

import once from '../../../../node_modules/@drupal/once/src/once.js';
import { createTwigTestRenderer } from '../../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const main = loadTemplate('emulsify-ui-kit:main');
const originalObserver = globalThis.ResizeObserver;
let resize;

beforeAll(async () => {
  globalThis.Drupal = { behaviors: {} };
  globalThis.once = once;
  await import('../../../../src/components/cta/cta.js');
  await import('../../../../src/components/navigation/base/base.js');
  await import('../../../../src/components/navigation/main/main.js');
  globalThis.ResizeObserver = class {
    constructor(callback) {
      resize = callback;
    }
    observe() {}
    disconnect() {}
  };
});

afterEach(() => {
  Drupal.behaviors.emulsifyMainNav.detach(document, {}, 'unload');
  Drupal.behaviors.emulsifyMenu.detach(document, {}, 'unload');
  Drupal.behaviors.emulsifyCta.detach(document, {}, 'unload');
  delete document.documentElement.clientWidth;
  delete document.documentElement.clientHeight;
  document.body.replaceChildren();
});

afterAll(() => {
  globalThis.ResizeObserver = originalObserver;
});

test.each([
  ['ltr', 320, 440, 220, 'left'],
  ['ltr', 960, 1080, 596, 'right'],
  ['rtl', 820, 940, 240, 'right'],
  ['rtl', 180, 300, 616, 'left'],
])('positions a %s item at %i', async (dir, left, right, start, edge) => {
  document.body.innerHTML = main.render({
    main__items: [
      { title: 'Visit', below: [{ title: 'Hours', url: '/hours' }] },
    ],
  });
  const menu = document.querySelector('.js-main-nav');
  const list = menu.querySelector('.js-menu__root-panel > .js-menu__list');
  const item = list.firstElementChild;
  const toggle = item.querySelector('.js-menu__toggle');
  const panel = item.querySelector('.js-menu__list');
  const offset = () => panel.style.getPropertyValue('--local-main-panel-start');
  const origin = () => panel.style.getPropertyValue('--local-main-panel-edge');
  let available = 1080;
  Object.defineProperty(document.documentElement, 'clientWidth', {
    value: 1280,
    configurable: true,
  });
  Object.defineProperty(menu, 'clientWidth', { get: () => available });
  Object.defineProperty(panel, 'offsetWidth', { value: 384 });
  menu.getBoundingClientRect = () => ({ left: 100, right: 1180 });
  list.getBoundingClientRect = () => ({ width: 600 });
  item.getBoundingClientRect = () => ({ left, right });
  panel.style.direction = dir;
  const { emulsifyCta, emulsifyMainNav } = Drupal.behaviors;
  emulsifyCta.attach(menu);
  emulsifyMainNav.attach(menu);
  expect(offset()).toBe('');
  toggle.click();
  expect(offset()).toBe(`${start}px`);
  expect(origin()).toBe(edge);

  // A centered menu can move without triggering its ResizeObserver.
  item.getBoundingClientRect = () => ({ left: 500, right: 620 });
  window.dispatchEvent(new Event('resize'));
  expect(offset()).toBe(dir === 'rtl' ? '560px' : '400px');
  menu.dir = panel.style.direction = dir === 'rtl' ? 'ltr' : 'rtl';
  await Promise.resolve();
  expect(offset()).toBe(dir === 'rtl' ? '400px' : '560px');

  available = 320;
  resize();
  item.getBoundingClientRect = () => ({ left: 600, right: 720 });
  available = 1080;
  resize();
  expect(offset()).toBe(dir === 'rtl' ? '500px' : '460px');
  emulsifyMainNav.detach(menu, {}, 'unload');
  window.dispatchEvent(new Event('resize'));
  expect(offset()).toBe('');
  expect(origin()).toBe('');
});

function renderMega({ header = false, dir = 'ltr', baseFirst = true } = {}) {
  const below = [{ title: 'Opening hours', url: '/hours' }];
  const html = main.render({
    main__submenu_layout: 'mega',
    main__items: [
      { title: 'Visit', below },
      { title: 'Borrow', below },
      { title: 'About', below, submenu_layout: 'dropdown' },
    ],
  });
  document.body.innerHTML = header
    ? `<header class="js-header">${html}</header>`
    : html;
  const menu = document.querySelector('.js-main-nav');
  const list = menu.querySelector('.js-menu__root-panel > .js-menu__list');
  const toggles = [...list.querySelectorAll('.js-menu__toggle')];
  const panels = toggles.map((button) =>
    document.getElementById(button.getAttribute('aria-controls')),
  );
  const geometry = { available: 800, scroll: 0 };
  Object.defineProperties(document.documentElement, {
    clientHeight: { value: 720, configurable: true },
    clientWidth: { value: 1280, configurable: true },
  });
  Object.defineProperty(menu, 'clientWidth', { get: () => geometry.available });
  for (const panel of panels) {
    panel.style.direction = dir;
    Object.defineProperty(panel, 'offsetWidth', { value: 384 });
  }
  if (header) {
    menu.closest('.js-header').getBoundingClientRect = () =>
      new DOMRect(50, 70 - geometry.scroll, 1180, 100);
  }
  menu.getBoundingClientRect = () =>
    new DOMRect(300, 100 - geometry.scroll, 800, 48);
  list.getBoundingClientRect = () => ({ width: 600 });
  const { emulsifyCta, emulsifyMenu, emulsifyMainNav } = Drupal.behaviors;
  emulsifyCta.attach(menu);
  if (baseFirst) emulsifyMenu.attach(menu);
  emulsifyMainNav.attach(menu);
  if (!baseFirst) emulsifyMenu.attach(menu);
  return { menu, toggles, panels, geometry };
}

test.each([
  [true, 'ltr', -300, 1280, 70, 550],
  [true, 'rtl', -180, 1280, 70, 550],
  [false, 'ltr', -300, 1280, 48, 572],
  [false, 'rtl', -180, 1280, 48, 572],
])(
  'spans the viewport below Header (%s) or standalone Main in %s',
  (header, dir, start, width, top, height) => {
    const { menu, toggles, panels, geometry } = renderMega({ header, dir });
    const prop = (name) =>
      panels[0].style.getPropertyValue(`--local-main-panel-${name}`);
    toggles[0].click();
    expect(prop('start')).toBe(`${start}px`);
    expect(prop('width')).toBe(`${width}px`);
    expect(prop('top')).toBe(`${top}px`);
    expect(prop('height')).toBe(`${height}px`);
    expect(prop('edge')).toBe('center');
    geometry.scroll = 50;
    window.dispatchEvent(new Event('scroll'));
    expect(prop('height')).toBe(`${height + 50}px`);
    expect(prop('top')).toBe(`${top}px`);
    geometry.available = 320;
    resize();
    expect(menu.dataset.menuMode).toBe('compact');
    window.dispatchEvent(new Event('scroll'));
    expect(prop('height')).toBe('');
    expect(prop('start')).toBe('');
  },
);

test.each([true, false])(
  'marks only mega replacements before sibling dismissal with Base first: %s',
  (baseFirst) => {
    const { menu, toggles, panels } = renderMega({ baseFirst });
    const [visit, borrow, about] = toggles;
    const switched = (panel) => panel.hasAttribute('data-main-switch');
    visit.click();
    expect(switched(panels[0])).toBe(false);
    borrow.click();
    expect(panels[0].hidden).toBe(true);
    expect(switched(panels[1])).toBe(true);
    borrow.click();
    expect(switched(panels[1])).toBe(false);
    borrow.click();
    expect(switched(panels[1])).toBe(false);
    about.click();
    expect(switched(panels[2])).toBe(false);
    expect(panels[2].style.getPropertyValue('--local-main-panel-width')).toBe(
      '',
    );
    visit.click();
    expect(switched(panels[0])).toBe(false);
    borrow.click();
    Drupal.behaviors.emulsifyMainNav.detach(menu, {}, 'unload');
    window.dispatchEvent(new Event('scroll'));
    expect(switched(panels[1])).toBe(false);
    expect(panels[1].style.getPropertyValue('--local-main-panel-width')).toBe(
      '',
    );
  },
);

test.each([false, true])(
  'uses the same links in inline and compact mode (CTA first %s)',
  (ctaFirst) => {
    const below = [
      { title: 'A', url: '/a' },
      {
        title: 'Group',
        below: [{ title: 'B', url: '/b', below: [{ title: 'C', url: '/c' }] }],
      },
      { title: 'D', url: '/d' },
    ];
    document.body.innerHTML = main.render({
      main__submenu_layout: 'mega',
      main__items: [{ title: 'Explore', url: '/explore', below }],
    });
    const menu = document.querySelector('.js-main-nav');
    const group = menu.querySelector('[data-menu-mega]');
    const columns = group.querySelector('ul');
    const original = [...columns.children];
    const toggle = menu.querySelector('[data-menu-toggle="submenu"]');
    const buttons = [...group.querySelectorAll('button')];
    const list = menu.querySelector('.js-menu__list');
    let available = 900;
    Object.defineProperty(menu, 'clientWidth', { get: () => available });
    list.getBoundingClientRect = () => ({ width: 500 });
    const { emulsifyCta, emulsifyMainNav, emulsifyMenu } = Drupal.behaviors;
    if (ctaFirst) emulsifyCta.attach(menu);
    emulsifyMenu.attach(menu);
    emulsifyMainNav.attach(menu);
    if (!ctaFirst) emulsifyCta.attach(menu);
    toggle.click();
    expect(columns.children).toHaveLength(2);
    expect(columns.firstElementChild.textContent.replace(/\s/g, '')).toBe('AD');
    expect(
      group.querySelector('[role=heading] .js-menu__fallback-label').hidden,
    ).toBe(false);
    toggle.click();
    toggle.click();
    for (const button of buttons) {
      expect(button.hidden).toBe(true);
      expect(
        document.getElementById(button.getAttribute('aria-controls')).hidden,
      ).toBe(false);
    }
    available = 300;
    resize();
    expect([...columns.children]).toEqual(original);
    expect(group.querySelector('[role=heading]')).toBeNull();
    for (const button of buttons) {
      expect(button.hidden).toBe(false);
      expect(button.getAttribute('aria-expanded')).toBe('false');
    }
    available = 900;
    resize();
    emulsifyMainNav.detach(menu, {}, 'unload');
    expect([...columns.children]).toEqual(original);
    expect(group.querySelector('[role=heading]')).toBeNull();
  },
);
