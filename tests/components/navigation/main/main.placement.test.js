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
  Drupal.behaviors.emulsifyCta.detach(document, {}, 'unload');
  delete document.documentElement.clientWidth;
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
