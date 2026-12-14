/**
 * @file Verifies Container rendering and supported inputs.
 */

import { readFileSync } from 'node:fs';
import { createTwigTestRenderer } from '../../helpers/twig.js';

const { jest } = import.meta;
const { compileTemplate, loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('@layout/container/container.twig');

function renderContainer(props) {
  document.body.innerHTML = template.render(props);
  return document.body.firstElementChild;
}

test('writes the section id and layout attributes on the wrapper', () => {
  const container = renderContainer({
    container__element: 'section',
    container__id: 'overview',
    container__width: 'wide',
    container__alignment: 'right',
    container__theme: 'cast-iron',
    container__theme__variation: 'dark',
    container__spacing: 'three-bottom',
    container__show_background: true,
    container__attributes: { 'aria-label': 'Overview' },
    container__inner__attributes: { 'data-extra': 'inner' },
    container__inner__additional_classes: ['section-content'],
  });

  expect(container.tagName).toBe('SECTION');
  expect(container.id).toBe('section-overview');
  expect(container.getAttribute('aria-label')).toBe('Overview');
  expect(container.dataset).toMatchObject({
    componentTheme: 'cast-iron dark',
    componentWidth: 'wide',
    componentAlignment: 'right',
    componentSpacing: 'three-bottom',
    componentBg: 'true',
  });
  expect(
    container.querySelector('.container__inner.section-content').dataset.extra,
  ).toBe('inner');
  expect(container.querySelector('.container__intro')).toBeNull();
});

test.each([
  [{ container__theme: 'cast-iron' }, 'cast-iron light'],
  [{ container__theme: 'sea-salt' }, 'sea-salt light'],
  [{ container__theme: 'blue-plate' }, 'blue-plate light'],
  [
    { container__theme: 'pilot-light', container__theme__variation: 'dark' },
    'pilot-light dark',
  ],
  [{ container__theme__variation: 'dark' }, 'cast-iron dark'],
  [{ container__theme: null, container__theme__variation: null }, undefined],
])('composes or inherits the theme for %j', (props, expected) => {
  const container = renderContainer(props);

  expect(container.dataset.componentTheme).toBe(expected);
  expect(container.dataset.componentWidth).toBe('content');
  expect(container.dataset.componentSpacing).toBe('one');
  expect(container.dataset.componentBg).toBeUndefined();
});

test.each([true, 'true'])('paints the background for %j', (value) => {
  const container = renderContainer({ container__show_background: value });

  expect(container.classList.contains('container--with-bg')).toBe(true);
  expect(container.dataset.componentBg).toBe('true');
});

test.each([
  [{}, 'cast-iron dark'],
  [{ container__theme__variation: 'light' }, 'cast-iron dark'],
  [
    { container__theme: 'sea-salt', container__theme__variation: 'light' },
    'sea-salt dark',
  ],
])('uses dark theme roles for a gradient with %j', (props, theme) => {
  const container = renderContainer({ ...props, container__gradient: true });

  expect(container.dataset.componentTheme).toBe(theme);
  expect(container.dataset.componentGradient).toBe('true');
  expect(container.dataset.componentBg).toBe('true');
});

test.each([false, null])('leaves the gradient off for %j', (gradient) => {
  const container = renderContainer({ container__gradient: gradient });

  expect(container.dataset.componentGradient).toBeUndefined();
  expect(container.dataset.componentTheme).toBeUndefined();
});

test.each([
  ['default', 'cast-iron light'],
  ['inverse', 'cast-iron dark'],
  ['standard', 'cast-iron light'],
  ['dark', 'cast-iron dark'],
  ['light', 'cast-iron light'],
])('maps the legacy theme %s to %s', (theme, expected) => {
  const container = renderContainer({ container__theme: theme });
  expect(container.dataset.componentTheme).toBe(expected);
});

test('keeps an explicitly requested variation without an installed theme', () => {
  const source = readFileSync(template.path, 'utf8').replace(
    /\{% import '@base\/_colorways\.twig' as colorways %\}/u,
    '{% macro default() %}{% endmacro %}{% import _self as colorways %}',
  );
  const unthemed = compileTemplate(source);
  for (const [props, variation] of [
    [{ container__theme: 'inverse' }, 'dark'],
    [{ container__theme: 'default' }, 'light'],
    [{ container__theme__variation: 'dark' }, 'dark'],
    [{ container__gradient: true }, 'dark'],
    [{}, undefined],
  ]) {
    document.body.innerHTML = unthemed.render(props);
    expect(document.body.firstElementChild.dataset.componentTheme).toBe(
      variation,
    );
  }
});

test.each([
  ['compressed', 'narrow'],
  ['compact', 'narrow'],
  ['standard', 'content'],
  ['extended', 'wide'],
  ['max', 'wide'],
  ['page', 'full'],
  [null, 'content'],
])('maps width %s to %s', (width, expected) => {
  const container = renderContainer({ container__width: width });
  expect(container.dataset.componentWidth).toBe(expected);
});

test('renders introductory content and a native link', () => {
  const container = renderContainer({
    container__overline: 'Field guide',
    container__heading: 'Start a workshop',
    container__heading_level: '3',
    container__subheading: 'A short checklist',
    container__text: '<p>Choose a time and venue.</p>',
    container__link__url: '/workshops',
    container__link__content: 'Find a workshop',
  });

  expect(container.querySelector('h3').textContent).toBe('Start a workshop');
  expect(container.querySelector('.container__text p').textContent).toBe(
    'Choose a time and venue.',
  );
  const link = container.querySelector('.container__intro a');
  expect(link.textContent).toBe('Find a workshop');
  expect(link.getAttribute('href')).toBe('/workshops');
});

test.each(['waves', 'blueprint', 'dot-grid', 'contour'])(
  'writes the %s texture on the outer wrapper',
  (texture) => {
    const container = renderContainer({ container__texture: texture });
    expect(container.dataset.componentTexture).toBe(texture);
  },
);

test.each([undefined, null, 'none', 'unknown'])(
  'omits an absent or unsupported texture %s',
  (texture) => {
    const container = renderContainer({ container__texture: texture });
    expect(container.hasAttribute('data-component-texture')).toBe(false);
  },
);

test('omits the introduction link when its URL scheme is rejected', () => {
  const container = renderContainer({
    container__heading: 'Workshops',
    container__link__url: 'data:text/html,example',
    container__link__content: 'Find a workshop',
  });
  expect(container.querySelector('.container__intro a')).toBeNull();
  expect(container.querySelector('.container__intro h2').textContent).toBe(
    'Workshops',
  );
});

test('renders slot variables in their layout regions ahead of fallback content', () => {
  const container = renderContainer({
    container__prefix: '<p id="prefix">Before the inner wrapper</p>',
    container__suffix: '<p id="suffix">After the inner wrapper</p>',
    container__content: '<p id="body">Workshop schedule</p>',
    container__intro__link: '<a href="/details">Workshop details</a>',
    container__link__url: '/fallback',
    container__link__content: 'Fallback link',
  });

  expect(container.firstElementChild.id).toBe('prefix');
  expect(container.lastElementChild.id).toBe('suffix');
  expect(container.querySelector('.container__inner #body')).not.toBeNull();
  expect(
    container.querySelector('.container__intro a').getAttribute('href'),
  ).toBe('/details');
  expect(container.querySelector('.placeholder')).toBeNull();
});

test('tracks viewport state once and detaches removed containers', async () => {
  const container = renderContainer({});
  const observe = jest.fn();
  const unobserve = jest.fn();
  const once = jest
    .fn()
    .mockReturnValueOnce([container])
    .mockReturnValueOnce([]);
  once.remove = jest.fn().mockReturnValue([container]);
  let reportIntersection;
  const intersectionObserver = jest.fn((callback) => {
    reportIntersection = callback;
    return { observe, unobserve };
  });
  const originalObserver = globalThis.IntersectionObserver;

  globalThis.Drupal = { behaviors: {} };
  globalThis.once = once;
  globalThis.IntersectionObserver = intersectionObserver;

  try {
    await import('../../../src/layout/container/container.js');
    const behavior = globalThis.Drupal.behaviors.emulsifyContainer;

    behavior.attach(container);
    behavior.attach(document);
    expect(once).toHaveBeenCalledWith('emulsify-container', [container]);
    expect(observe).toHaveBeenCalledTimes(1);
    expect(observe).toHaveBeenCalledWith(container);

    reportIntersection([{ target: container, isIntersecting: true }]);
    expect(container.classList.contains('active')).toBe(true);
    expect(container.classList.contains('scrolled')).toBe(true);

    reportIntersection([{ target: container, isIntersecting: false }]);
    expect(container.classList.contains('active')).toBe(false);
    expect(container.classList.contains('scrolled')).toBe(true);

    behavior.detach(container, {}, 'unload');
    expect(unobserve).toHaveBeenCalledWith(container);
  } finally {
    delete globalThis.Drupal;
    delete globalThis.once;
    globalThis.IntersectionObserver = originalObserver;
  }
});
