/**
 * @file Checks the opt-in Stats Group entrance against server-rendered values.
 */

import once from '../../../node_modules/@drupal/once/src/once.js';
import { createTwigTestRenderer } from '../../helpers/twig.js';

const { jest } = import.meta;
const template = createTwigTestRenderer().loadTemplate(
  'emulsify-ui-kit:stats-group',
);
const values = ['$3.5M', '12,480+', '−4.2%', 'No change'];
let behavior;
let section;
let metrics;
let notify;
let finish;
let disconnect;
let motion;

beforeAll(async () => {
  window.Drupal = { behaviors: {} };
  window.once = once;
  await import('../../../src/components/stats-group/stats-group.js');
  behavior = window.Drupal.behaviors.emulsifyStatsGroup;
});

function render(numerals = 'rolling') {
  document.body.innerHTML = template.render({
    stats_group__numerals: numerals,
    stats_group__items: values.map((metric) => ({
      metric,
      description: 'Measure',
    })),
  });
  section = document.body.firstElementChild;
  metrics = [...section.querySelectorAll('.stats-group__metric')];
}

beforeEach(() => {
  motion = { matches: false };
  window.matchMedia = () => motion;
  disconnect = jest.fn();
  window.IntersectionObserver = jest
    .fn()
    .mockImplementation((callback, options) => {
      expect(options.threshold).toBe(0.4);
      notify = (ratio) =>
        callback([
          { target: section, isIntersecting: true, intersectionRatio: ratio },
        ]);
      return { observe: jest.fn(), disconnect };
    });
  const finished = new Promise((resolve) => {
    finish = resolve;
  });
  Element.prototype.getAnimations = () => [{ finished }];
  render();
  for (const metric of metrics)
    metric.style.setProperty('--stats-group-numerals', 'rolling');
});

afterEach(() => {
  behavior.detach(document, {}, 'unload');
  delete Element.prototype.getAnimations;
  document.body.replaceChildren();
});

test('waits for 40%, keeps the final text and only rolls digits', async () => {
  const original = metrics.map((metric) => metric.firstChild);
  behavior.attach(document);
  behavior.attach(section);
  expect(window.IntersectionObserver).toHaveBeenCalledTimes(1);
  notify(0.39);
  expect(metrics.map((metric) => metric.textContent)).toEqual(values);
  notify(0.4);
  expect(disconnect).toHaveBeenCalled();
  for (const [i, metric] of metrics.entries()) {
    if (i === 3) {
      expect(metric.childNodes).toHaveLength(1);
      continue;
    }
    const layer = metric.querySelector('[aria-hidden="true"]');
    expect(metric.firstElementChild.textContent).toBe(values[i]);
    const strips = [...layer.querySelectorAll('.stats-group__strip')];
    expect(strips).toHaveLength(values[i].match(/\d/g).length);
    let previous = -1;
    for (const strip of strips) {
      const digits = strip.textContent.replace(/\s/g, '');
      expect(digits[0]).toBe('0');
      expect(digits.length).toBeGreaterThan(previous);
      previous = digits.length;
      strip.textContent = digits.at(-1);
    }
    expect(layer.textContent).toBe(values[i]);
  }
  finish();
  await new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
  for (const [i, metric] of metrics.entries()) {
    expect(metric.childNodes).toHaveLength(1);
    expect(metric.firstChild).toBe(original[i]);
  }
  behavior.detach(section, {}, 'unload');
  behavior.attach(section);
  expect(window.IntersectionObserver).toHaveBeenCalledTimes(1);
});

test('static and reduced motion do not start observing', () => {
  render('static');
  behavior.attach(document);
  render();
  motion.matches = true;
  behavior.attach(section);
  expect(window.IntersectionObserver).not.toHaveBeenCalled();
});

test('leaves the DOM alone when the skin has not enabled rolling', () => {
  render();
  const markup = section.outerHTML;
  behavior.attach(section);
  notify(1);
  expect(section.outerHTML).toBe(markup);
});

test('checks motion again when entering the viewport', () => {
  const markup = section.outerHTML;
  behavior.attach(section);
  motion.matches = true;
  notify(1);
  expect(section.outerHTML).toBe(markup);
});

test('unload disconnects a pending observer and restores an interrupted roll', () => {
  behavior.attach(section);
  behavior.detach(section, {}, 'unload');
  expect(disconnect).toHaveBeenCalled();
  behavior.attach(section);
  notify(1);
  expect(section.querySelector('.stats-group__strip')).not.toBeNull();
  behavior.detach(document, {}, 'unload');
  expect(metrics.map((metric) => metric.innerHTML)).toEqual(values);
});
