/**
 * @file Checks full-screen Hero measurements and Drupal attachment.
 */

import once from '../../../node_modules/@drupal/once/src/once.js';
import { createTwigTestRenderer } from '../../helpers/twig.js';

const { jest } = import.meta;
const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:hero');
const originalResizeObserver = window.ResizeObserver;
const originalScrollY = Object.getOwnPropertyDescriptor(window, 'scrollY');
const observers = [];
let behavior;

function render(height = 'full') {
  const markup = template.render({
    hero__heading: 'Visit the garden',
    hero__height: height,
  });
  document.body.innerHTML = `<header class="js-header"></header><main>${markup}</main>`;
  return document.querySelector('main > section');
}

beforeAll(async () => {
  window.Drupal = { behaviors: {} };
  window.once = once;
  await import('../../../src/components/hero/hero.js');
  behavior = window.Drupal.behaviors.emulsifyHero;
});

beforeEach(() => {
  window.ResizeObserver = class {
    constructor(update) {
      this.update = update;
      observers.push(this);
    }

    observe = jest.fn();
    disconnect = jest.fn();
  };
});

afterEach(() => {
  behavior.detach(document, {}, 'unload');
  document.body.replaceChildren();
  Object.defineProperty(window, 'scrollY', originalScrollY);
  window.ResizeObserver = originalResizeObserver;
  observers.length = 0;
});

afterAll(() => {
  delete window.Drupal;
  delete window.once;
});

test('measures the full opener from the page top even after a fragment jump', () => {
  const hero = render();
  Object.defineProperty(window, 'scrollY', { configurable: true, value: 480 });
  let beforeHero = 96;
  hero.getBoundingClientRect = () => ({ top: beforeHero - window.scrollY });
  behavior.attach(hero);
  behavior.attach(document);
  expect(observers).toHaveLength(1);
  expect(observers[0].observe).toHaveBeenCalledWith(
    document.querySelector('header'),
  );
  expect(hero.style.getPropertyValue('--local-hero-offset')).toBe('96px');

  beforeHero = 128;
  observers[0].update();
  expect(hero.style.getPropertyValue('--local-hero-offset')).toBe('128px');
});

test('releases the measurement on unload and can attach again', () => {
  const hero = render();
  behavior.attach(document);
  behavior.detach(hero, {}, 'move');
  expect(observers[0].disconnect).not.toHaveBeenCalled();
  behavior.detach(hero, {}, 'unload');
  expect(observers[0].disconnect).toHaveBeenCalledTimes(1);
  expect(hero.style.getPropertyValue('--local-hero-offset')).toBe('');

  behavior.attach(hero);
  expect(observers).toHaveLength(2);
});

test.each(['auto', 'half', 'three-quarters'])(
  'leaves the %s height to CSS',
  (height) => {
    const hero = render(height);
    behavior.attach(document);
    expect(observers).toHaveLength(0);
    expect(hero.style.getPropertyValue('--local-hero-offset')).toBe('');
  },
);

test('reserves the initial offset even when resize observation is unavailable', () => {
  delete window.ResizeObserver;
  const hero = render();
  hero.getBoundingClientRect = () => ({ top: 60 });
  behavior.attach(document);
  expect(hero.style.getPropertyValue('--local-hero-offset')).toBe('60px');
});

test('never expands a standalone Hero past the screen for a negative offset', () => {
  const hero = render();
  document.querySelector('header').remove();
  hero.getBoundingClientRect = () => ({ top: -20 });
  behavior.attach(document);
  expect(observers).toHaveLength(0);
  expect(hero.style.getPropertyValue('--local-hero-offset')).toBe('0px');
});
