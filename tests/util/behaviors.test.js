/**
 * @file Checks the browser behaviors shim and its compatibility with Drupal's once.
 */

import { readFileSync } from 'node:fs';
import drupalOnce from '../../node_modules/@drupal/once/src/once.js';
import { createTwigTestRenderer } from '../helpers/twig.js';

const { jest } = import.meta;
const { loadTemplate } = createTwigTestRenderer();

function loadScript(path) {
  const script = document.createElement('script');
  script.textContent = readFileSync(new URL(path, import.meta.url), 'utf8');
  document.head.append(script);
  script.remove();
}

const loadShim = () => loadScript('../../src/util/behaviors.js');
const finishLoading = () =>
  document.dispatchEvent(new Event('DOMContentLoaded'));
const panelFor = (button) =>
  document.getElementById(button.getAttribute('aria-controls'));

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
});

afterEach(() => {
  finishLoading();
  delete window.Drupal;
  delete window.drupalSettings;
  delete window.once;
  document.body.replaceChildren();
  document.documentElement.removeAttribute('data-once');
  window.history.replaceState(null, '', window.location.pathname);
  jest.clearAllTimers();
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test('provides the behavior globals when they are missing', () => {
  loadShim();

  expect(window.Drupal).toMatchObject({
    behaviors: {},
    attachBehaviors: expect.any(Function),
    detachBehaviors: expect.any(Function),
  });
  expect(window.drupalSettings).toEqual({});
  expect(window.once).toEqual(expect.any(Function));
});

test('preserves an existing behavior registry, settings, and once implementation', () => {
  const registry = {};
  const drupal = { behaviors: registry };
  const settings = { theme: 'example' };
  window.Drupal = drupal;
  window.drupalSettings = settings;
  window.once = drupalOnce;

  loadShim();

  expect(window.Drupal).toBe(drupal);
  expect(window.Drupal.behaviors).toBe(registry);
  expect(window.drupalSettings).toBe(settings);
  expect(window.once).toBe(drupalOnce);
  expect(window.Drupal.attachBehaviors).toEqual(expect.any(Function));
});

test('leaves an existing Drupal runtime entirely in control', () => {
  const drupal = {
    behaviors: {},
    attachBehaviors: jest.fn(),
    detachBehaviors: jest.fn(),
  };
  window.Drupal = drupal;

  loadShim();
  finishLoading();
  jest.advanceTimersByTime(0);

  expect(window.Drupal).toBe(drupal);
  expect(window.drupalSettings).toBeUndefined();
  expect(window.once).toBeUndefined();
  expect(drupal.attachBehaviors).not.toHaveBeenCalled();
  expect(drupal.detachBehaviors).not.toHaveBeenCalled();
});

test('attaches behaviors registered before and after the shim at DOMContentLoaded', () => {
  const early = jest.fn();
  const late = jest.fn();
  window.Drupal = { behaviors: { early: { attach: early } } };

  loadShim();
  window.Drupal.behaviors.late = { attach: late };
  loadShim();
  expect(early).not.toHaveBeenCalled();
  expect(late).not.toHaveBeenCalled();

  finishLoading();
  finishLoading();
  expect(early).toHaveBeenCalledTimes(1);
  expect(late).toHaveBeenCalledTimes(1);
  expect(early).toHaveBeenCalledWith(document, window.drupalSettings);
  expect(late).toHaveBeenCalledWith(document, window.drupalSettings);
});

test('schedules initial attachment in a task when the document is already loaded', () => {
  jest.spyOn(document, 'readyState', 'get').mockReturnValue('complete');
  const attach = jest.fn();

  loadShim();
  window.Drupal.behaviors.late = { attach };
  expect(attach).not.toHaveBeenCalled();

  jest.advanceTimersByTime(0);
  expect(attach).toHaveBeenCalledTimes(1);
  expect(attach).toHaveBeenCalledWith(document, window.drupalSettings);
});

test('attaches new content once and forwards the explicit detach context and trigger', () => {
  document.body.innerHTML = '<div class="probe" id="original"></div>';
  const processed = jest.fn();
  const detach = jest.fn();

  loadShim();
  window.Drupal.behaviors.probe = {
    attach: jest.fn((context) => {
      window.once('probe', '.probe', context).forEach(processed);
    }),
    detach,
  };
  finishLoading();
  const original = document.getElementById('original');
  const context = document.createElement('section');
  context.innerHTML = '<div class="probe"></div>';
  document.body.append(context);
  const added = context.firstElementChild;
  const settings = { context: 'ajax' };

  window.Drupal.attachBehaviors(context, settings);
  window.Drupal.attachBehaviors(context, settings);
  window.Drupal.detachBehaviors(context, settings, 'unload');

  expect(processed.mock.calls.map(([element]) => element)).toEqual([
    original,
    added,
  ]);
  expect(window.Drupal.behaviors.probe.attach).toHaveBeenLastCalledWith(
    context,
    settings,
  );
  expect(detach).toHaveBeenCalledTimes(1);
  expect(detach).toHaveBeenCalledWith(context, settings, 'unload');
});

test('shares data-once markers with the real Drupal once package', () => {
  document.body.innerHTML = '<section><div class="probe"></div></section>';
  const context = document.querySelector('section');
  const probes = context.querySelectorAll('.probe');
  const [element] = probes;

  loadShim();
  const { once } = window;

  expect(drupalOnce('from-drupal', element)).toEqual([element]);
  expect(once('from-drupal', '.probe', context)).toEqual([]);
  expect(once.filter('from-drupal', probes)).toEqual([element]);
  expect(once.find('from-drupal', context)).toEqual([element]);

  expect(once('from-shim', '.probe', context)).toEqual([element]);
  expect(element.getAttribute('data-once')).toBe('from-drupal from-shim');
  expect(once.find()).toEqual([element]);
  expect(drupalOnce('from-shim', element)).toEqual([]);
  expect(drupalOnce.filter('from-shim', [element])).toEqual([element]);
  expect(drupalOnce.find('from-shim', context)).toEqual([element]);

  expect(once.remove('from-drupal', probes)).toEqual([element]);
  expect(element.getAttribute('data-once')).toBe('from-shim');
  expect(drupalOnce.remove('from-shim', element)).toEqual([element]);
  expect(element.hasAttribute('data-once')).toBe(false);
  expect(once.find()).toEqual([]);
});

test('logs individual attach and detach errors and continues with the other behaviors', () => {
  const report = jest.spyOn(console, 'error').mockImplementation(() => {});
  const error = new Error('Behavior failed');
  const fail = () => {
    throw error;
  };
  const attach = jest.fn();
  const detach = jest.fn();

  loadShim();
  window.Drupal.behaviors.broken = { attach: fail, detach: fail };
  window.Drupal.behaviors.other = { attach, detach };
  finishLoading();
  window.Drupal.detachBehaviors();

  expect(attach).toHaveBeenCalledWith(document, window.drupalSettings);
  expect(detach).toHaveBeenCalledWith(
    document,
    window.drupalSettings,
    'unload',
  );
  expect(report).toHaveBeenCalledTimes(2);
  expect(report.mock.calls.every((args) => args.includes(error))).toBe(true);
});

test.each([true, false])(
  'enhances rendered disclosures through the shim with CTA first: %s',
  (ctaFirst) => {
    const accordion = loadTemplate('emulsify-ui-kit:accordion');
    const tabs = loadTemplate('emulsify-ui-kit:tabs');
    const menu = loadTemplate('emulsify-ui-kit:base');
    const search = loadTemplate('emulsify-ui-kit:search');

    document.body.innerHTML = [
      accordion.render({
        accordion__id: 'shim-accordion',
        accordion__items: [
          { id: 'hours', heading: 'Hours', content: 'Open weekdays.' },
        ],
      }),
      tabs.render({
        tabs__id: 'shim-tabs',
        tabs__items: [
          { id: 'services', label: 'Services', content: 'Ask a librarian.' },
          { id: 'access', label: 'Access', content: 'Use the ramp.' },
        ],
      }),
      search.render({
        search__id: 'shim-search',
        search__show_toggle: true,
      }),
      menu.render({
        base__id: 'shim-menu',
        base__collapse_menu: true,
        base__items: [{ id: 'visit', title: 'Visit', url: '/visit' }],
      }),
    ].join('');

    const accordionToggle = document.querySelector('.js-accordion__toggle');
    const accordionHeading = accordionToggle.parentElement;
    const staticHeading = document.querySelector(
      '.js-accordion__static-heading',
    );
    const tabList = document.querySelector('.js-tabs__nav');
    const secondTab = tabList.querySelectorAll('.js-tabs__tab')[1];
    const menuToggle = document.querySelector('.js-menu__toggle');
    const searchToggle = document.querySelector('.js-search__toggle');
    expect(accordionToggle.hidden).toBe(false);
    expect(accordionHeading.hidden).toBe(false);
    expect(staticHeading.hidden).toBe(false);
    expect(accordionToggle.getAttribute('aria-expanded')).toBe('false');
    expect(panelFor(accordionToggle).getAttribute('hidden')).toBe(
      'until-found',
    );
    expect(tabList.hidden).toBe(false);
    expect(panelFor(secondTab).getAttribute('hidden')).toBe('until-found');
    expect(menuToggle.hidden).toBe(true);
    expect(searchToggle.hidden).toBe(true);

    const report = jest.spyOn(console, 'error').mockImplementation(() => {});
    loadShim();
    if (ctaFirst) loadScript('../../src/components/cta/cta.js');
    loadScript('../../src/components/forms/search/search.js');
    loadScript('../../src/components/accordion/accordion.js');
    loadScript('../../src/components/tabs/tabs.js');
    loadScript('../../src/components/navigation/base/base.js');
    if (!ctaFirst) loadScript('../../src/components/cta/cta.js');
    finishLoading();

    expect(accordionToggle.hidden).toBe(false);
    expect(accordionHeading.hidden).toBe(false);
    expect(staticHeading.hidden).toBe(false);
    expect(tabList.hidden).toBe(false);
    expect(menuToggle.hidden).toBe(false);
    expect(searchToggle.hidden).toBe(false);
    for (const control of [
      accordionToggle,
      secondTab,
      menuToggle,
      searchToggle,
    ]) {
      const panel = panelFor(control);
      expect(panel.hidden).toBe(true);
      control.click();
      expect(panel.hidden).toBe(false);
    }

    window.Drupal.detachBehaviors();
    expect(report).not.toHaveBeenCalled();
  },
);
