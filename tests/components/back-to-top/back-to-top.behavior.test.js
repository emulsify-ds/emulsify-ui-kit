/**
 * @file Verifies smooth activation, the visibility observer, and focus return.
 */

import { jest } from '@jest/globals';
import once from '../../../node_modules/@drupal/once/src/once.js';

const observations = [];
let behavior;

beforeAll(async () => {
  window.Drupal = { behaviors: {} };
  window.once = once;
  await import('../../../src/components/back-to-top/back-to-top.js');
  behavior = window.Drupal.behaviors.emulsifyBackToTop;
});

beforeEach(() => {
  window.CSS = { supports: jest.fn().mockReturnValue(false) };
  window.matchMedia = jest.fn().mockReturnValue({ matches: true });
  window.IntersectionObserver = jest.fn().mockImplementation((update) => {
    const state = { update, observe: jest.fn(), disconnect: jest.fn() };
    observations.push(state);
    return state;
  });
  document.body.innerHTML =
    '<header id="top" tabindex="-1"></header><a class="js-back-to-top" href="#top">Return</a>';
});

afterEach(() => {
  behavior.detach(document, {}, 'unload');
  jest.useRealTimers();
  document.body.replaceChildren();
  observations.length = 0;
  delete window.CSS;
  delete window.matchMedia;
  delete window.IntersectionObserver;
});

afterAll(() => {
  delete window.Drupal;
  delete window.once;
});

test('runs no fallback if native scroll-state queries are supported', () => {
  window.CSS.supports.mockReturnValue(true);
  behavior.attach(document);
  expect(window.IntersectionObserver).not.toHaveBeenCalled();
  expect(document.querySelector('[data-back-to-top-visible]')).toBeNull();
});

test('leaves the fragment link visible when no observer is available', () => {
  delete window.IntersectionObserver;
  behavior.attach(document);
  expect(
    document.querySelector('.js-back-to-top').dataset.backToTopVisible,
  ).toBeUndefined();
});

test('observes the sentinel once, toggles visibility, and restores fragment target focus', () => {
  const link = document.querySelector('.js-back-to-top');
  behavior.attach(link);
  behavior.attach(document);
  expect(observations).toHaveLength(1);
  const [observation] = observations;
  expect(observation.observe).toHaveBeenCalledWith(
    document.querySelector('.back-to-top__sentinel[aria-hidden="true"]'),
  );

  observation.update([{ isIntersecting: true }]);
  expect(link.dataset.backToTopVisible).toBe('false');
  observation.update([{ isIntersecting: false }]);
  expect(link.dataset.backToTopVisible).toBe('true');

  link.focus();
  observation.update([{ isIntersecting: true }]);
  expect(document.activeElement).toBe(document.getElementById('top'));
  expect(link.dataset.backToTopVisible).toBe('false');
});

test('disconnects on unload and can attach after insertion', () => {
  const link = document.querySelector('.js-back-to-top');
  behavior.attach(document);
  const [observation] = observations;
  observation.update([{ isIntersecting: false }]);
  behavior.detach(link, {}, 'move');
  expect(observation.disconnect).not.toHaveBeenCalled();

  behavior.detach(link, {}, 'unload');
  expect(observation.disconnect).toHaveBeenCalledTimes(1);
  expect(document.querySelector('.back-to-top__sentinel')).toBeNull();
  expect(link.dataset.backToTopVisible).toBeUndefined();

  behavior.attach(link);
  expect(observations).toHaveLength(2);
});

function activate(link, options) {
  const event = new MouseEvent('click', { cancelable: true, ...options });
  link.dispatchEvent(event);
  return event;
}

test('keeps smooth activation active through a queued scroll event', () => {
  jest.useFakeTimers();
  window.CSS.supports.mockReturnValue(true);
  const link = document.querySelector('.js-back-to-top');
  const root = document.documentElement;
  // Firefox can expose the document's base target when the link has none.
  Object.defineProperty(link, 'target', { value: '_parent' });
  behavior.attach(link);
  const event = activate(link);

  expect(window.matchMedia).toHaveBeenCalledWith(
    '(prefers-reduced-motion: no-preference)',
  );
  expect(event.defaultPrevented).toBe(false);
  expect(root.hasAttribute('data-back-to-top-smooth')).toBe(true);
  window.dispatchEvent(new Event('scroll'));
  expect(root.hasAttribute('data-back-to-top-smooth')).toBe(true);
  jest.advanceTimersByTime(100);
  expect(root.hasAttribute('data-back-to-top-smooth')).toBe(false);
});

test('also clears the smooth state when the page is already at the target or on unload', () => {
  jest.useFakeTimers();
  const link = document.querySelector('.js-back-to-top');
  const root = document.documentElement;
  behavior.attach(link);
  activate(link);
  expect(root.hasAttribute('data-back-to-top-smooth')).toBe(true);
  jest.advanceTimersByTime(100);
  expect(root.hasAttribute('data-back-to-top-smooth')).toBe(false);

  activate(link);
  expect(root.hasAttribute('data-back-to-top-smooth')).toBe(true);
  behavior.detach(link, {}, 'unload');
  expect(root.hasAttribute('data-back-to-top-smooth')).toBe(false);
  activate(link);
  expect(root.hasAttribute('data-back-to-top-smooth')).toBe(false);
});

test('keeps reduced-motion and alternate link activations native', () => {
  const link = document.querySelector('.js-back-to-top');
  const root = document.documentElement;
  behavior.attach(link);

  window.matchMedia.mockReturnValue({ matches: false });
  expect(activate(link).defaultPrevented).toBe(false);
  expect(root.hasAttribute('data-back-to-top-smooth')).toBe(false);
  window.matchMedia.mockReturnValue({ matches: true });
  for (const options of [
    { altKey: true },
    { ctrlKey: true },
    { metaKey: true },
    { shiftKey: true },
    { button: 1 },
  ]) {
    expect(activate(link, options).defaultPrevented).toBe(false);
    expect(root.hasAttribute('data-back-to-top-smooth')).toBe(false);
  }
  link.target = '_blank';
  expect(activate(link).defaultPrevented).toBe(false);
  expect(root.hasAttribute('data-back-to-top-smooth')).toBe(false);
});

test('dismisses the label on Escape and shows it again on a new focus', () => {
  const link = document.querySelector('.js-back-to-top');
  const dismissed = 'data-back-to-top-label-dismissed';
  behavior.attach(link);
  link.focus();
  const escape = new KeyboardEvent('keydown', {
    key: 'Escape',
    bubbles: true,
    cancelable: true,
  });

  link.dispatchEvent(escape);
  expect(escape.defaultPrevented).toBe(true);
  expect(link.hasAttribute(dismissed)).toBe(true);
  expect(document.activeElement).toBe(link);

  link.blur();
  link.focus();
  expect(link.hasAttribute(dismissed)).toBe(false);
  behavior.detach(link, {}, 'unload');
  link.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
  );
  expect(link.hasAttribute(dismissed)).toBe(false);
});

test('dismisses the hovered label without focusing the link', () => {
  const link = document.querySelector('.js-back-to-top');
  const dismissed = 'data-back-to-top-label-dismissed';
  behavior.attach(link);

  link.dispatchEvent(new Event('pointerenter'));
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  expect(link.hasAttribute(dismissed)).toBe(true);
  expect(document.activeElement).not.toBe(link);

  link.dispatchEvent(new Event('pointerleave'));
  link.dispatchEvent(new Event('pointerenter'));
  expect(link.hasAttribute(dismissed)).toBe(false);
});
