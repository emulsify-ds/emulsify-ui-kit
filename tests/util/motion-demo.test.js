/**
 * @file Verifies the Storybook motion controls and repeat initialization.
 */

import { initMotionDemo } from '../../src/util/motion-demo.js';
import { createTwigTestRenderer } from '../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('@base/motion/motion.twig');

beforeEach(() => {
  document.body.innerHTML = template({ sections: [] });
  initMotionDemo(document.body);
});

test('the disclosure updates its paired panel and keeps focus', () => {
  const button = document.querySelector('.js-motion-toggle');
  const panel = document.getElementById(button.getAttribute('aria-controls'));
  expect(button.getAttribute('aria-expanded')).toBe('false');
  expect(panel.hasAttribute('aria-hidden')).toBe(false);

  button.focus();
  button.click();
  expect(button.textContent).toBe('Hide content');
  expect(button.getAttribute('aria-expanded')).toBe('true');
  expect(panel.dataset.motionState).toBe('open');
  expect(document.activeElement).toBe(button);

  button.click();
  expect(button.textContent).toBe('Show content');
  expect(button.getAttribute('aria-expanded')).toBe('false');
  expect(panel.dataset.motionState).toBe('closed');
});

test('each entrance can play and reset independently without a pressed state', () => {
  const buttons = document.querySelectorAll('.js-motion-entrance-button');
  expect(buttons).toHaveLength(5);

  for (const button of buttons) {
    const target = document.getElementById(
      button.getAttribute('aria-controls'),
    );
    const label = button.textContent;
    expect(label).toMatch(/^Play /u);
    button.click();
    expect(button.textContent).toBe(label.replace(/^Play /u, 'Reset '));
    expect(button.hasAttribute('aria-pressed')).toBe(false);
    expect(target.dataset.motionPlayed).toBe('true');
    expect(
      document.querySelectorAll(
        '.js-motion-entrance[data-motion-played="true"]',
      ),
    ).toHaveLength(1);

    button.click();
    expect(button.textContent).toBe(label);
    expect(target.dataset.motionPlayed).toBe('false');
  }
});

test('repeated initialization toggles only once and a new mount works', () => {
  initMotionDemo(document.body);
  document.querySelector('.js-motion-toggle').click();
  expect(document.querySelector('.js-motion-panel').dataset.motionState).toBe(
    'open',
  );

  document.body.innerHTML = template({ sections: [] });
  initMotionDemo(document.body);
  document.querySelector('.js-motion-toggle').click();
  expect(document.querySelector('.js-motion-panel').dataset.motionState).toBe(
    'open',
  );
});

test('replay restarts the CSS timings together and leaves focus on the button', () => {
  const button = document.querySelector('.js-motion-replay');
  const timings = document.getElementById(button.getAttribute('aria-controls'));
  const animations = [160, 240, 360, 560].map((currentTime) => ({
    currentTime,
    play() {
      this.played = true;
    },
  }));
  timings.getAnimations = ({ subtree }) => (subtree ? animations : []);
  button.focus();
  button.click();
  expect(document.activeElement).toBe(button);
  expect(
    animations.every(({ currentTime, played }) => currentTime === 0 && played),
  ).toBe(true);
});
