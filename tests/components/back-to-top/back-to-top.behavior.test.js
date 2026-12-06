/**
 * @file Verifies the visibility observer fallback and focus on a return to top.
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
  document.body.replaceChildren();
  observations.length = 0;
  delete window.CSS;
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
  expect(document.querySelector('[data-once]')).toBeNull();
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
