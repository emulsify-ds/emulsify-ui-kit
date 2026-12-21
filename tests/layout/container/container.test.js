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

test('only opts a valid gradient into ambient motion', () => {
  for (const gradient of ['option-1', 'option-2', 'option-3']) {
    const props = { container__gradient: gradient };
    expect(
      renderContainer(props).querySelector('.container__ambient'),
    ).toBeNull();
    const section = renderContainer({
      ...props,
      container__ambient: true,
      container__pause_label: 'Pause the gradient',
    });
    expect(section.dataset.componentAmbient).toBe('true');
    expect(
      section.querySelector('.container__ambient').getAttribute('aria-hidden'),
    ).toBe('true');
    expect(section.querySelector('.container__pause').textContent.trim()).toBe(
      'Pause the gradient',
    );
  }
  for (const gradient of [undefined, 'none', 'option-4']) {
    const section = renderContainer({
      container__gradient: gradient,
      container__ambient: true,
    });
    expect(section.dataset.componentAmbient).toBeUndefined();
    expect(
      section.querySelector('.container__ambient, .container__pause'),
    ).toBeNull();
  }
});

test('writes the section id and layout attributes on the wrapper', () => {
  const container = renderContainer({
    container__element: 'section',
    container__id: 'overview',
    container__width: 'wide',
    container__alignment: 'right',
    container__colorway: 'cast-iron',
    container__colorway__variation: 'dark',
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
    componentColorway: 'cast-iron dark',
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
  [{ container__colorway: 'cast-iron' }, 'cast-iron light'],
  [{ container__colorway: 'sea-salt' }, 'sea-salt light'],
  [{ container__colorway: 'blue-plate' }, 'blue-plate light'],
  [
    {
      container__colorway: 'pilot-light',
      container__colorway__variation: 'dark',
    },
    'pilot-light dark',
  ],
  [{ container__colorway__variation: 'dark' }, 'cast-iron dark'],
  [{}, undefined],
  [{ container__colorway: 'retired' }, 'cast-iron light'],
  [
    { container__colorway: null, container__colorway__variation: null },
    undefined,
  ],
])('composes or inherits the colorway for %j', (props, expected) => {
  const container = renderContainer(props);

  expect(container.dataset.componentColorway).toBe(expected);
  expect(container.dataset.componentWidth).toBe('content');
  expect(container.dataset.componentSpacing).toBe('one');
  expect(container.dataset.componentBg).toBeUndefined();
});

test.each([true, 'true'])('paints the background for %j', (value) => {
  const container = renderContainer({ container__show_background: value });

  expect(container.classList.contains('container--with-bg')).toBe(true);
  expect(container.dataset.componentBg).toBe('true');
  expect(container.dataset.componentColorway).toBeUndefined();
});

test.each([
  [{}, 'cast-iron dark'],
  [{ container__colorway__variation: 'light' }, 'cast-iron dark'],
  [
    {
      container__colorway: 'sea-salt',
      container__colorway__variation: 'light',
    },
    'sea-salt dark',
  ],
])('uses dark colorway roles for a gradient with %j', (props, colorway) => {
  for (const gradient of ['option-1', 'option-2', 'option-3']) {
    const container = renderContainer({
      ...props,
      container__gradient: gradient,
    });

    expect(container.dataset.componentColorway).toBe(colorway);
    expect(container.dataset.componentGradient).toBe(gradient);
    expect(container.dataset.componentBg).toBe('true');
  }
});

test.each(['none', null, true, false, 'true', 'option-4'])(
  'leaves the gradient off for %j',
  (gradient) => {
    const container = renderContainer({ container__gradient: gradient });

    expect(container.dataset.componentGradient).toBeUndefined();
    expect(container.dataset.componentColorway).toBeUndefined();
  },
);

function withColorways(names, defaultName) {
  const source = readFileSync(template.path, 'utf8').replace(
    /\{% import '@base\/_colorways\.twig' as colorways %\}/u,
    `{% macro default() %}${defaultName}{% endmacro %}{% macro names() %}${names.join(' ')}{% endmacro %}{% import _self as colorways %}`,
  );
  return compileTemplate(source);
}

test('validates complete names against a custom install and falls back to its own default', () => {
  const custom = withColorways(['orchard', 'river-stone'], 'river-stone');
  for (const [props, expected] of [
    [{ container__colorway: 'orchard' }, 'orchard light'],
    [{ container__colorway: 'river' }, 'river-stone light'],
    [{ container__colorway: 'orchard dark' }, 'river-stone light'],
    [
      {
        container__colorway: 'cast-iron',
        container__colorway__variation: 'dark',
      },
      'river-stone dark',
    ],
    [{ container__colorway__variation: 'dark' }, 'river-stone dark'],
  ]) {
    document.body.innerHTML = custom.render(props);
    expect(document.body.firstElementChild.dataset.componentColorway).toBe(
      expected,
    );
  }
});

test('keeps an explicitly requested variation without installed colorways', () => {
  const system = withColorways([], '');
  for (const [props, variation] of [
    [{ container__colorway: 'retired' }, 'light'],
    [
      {
        container__colorway: 'retired',
        container__colorway__variation: 'dark',
      },
      'dark',
    ],
    [{ container__colorway__variation: 'dark' }, 'dark'],
    [{ container__gradient: 'option-1' }, 'dark'],
    [{}, undefined],
  ]) {
    document.body.innerHTML = system.render(props);
    expect(document.body.firstElementChild.dataset.componentColorway).toBe(
      variation,
    );
  }
});

test.each([
  [
    'header',
    'header',
    { header__id: 'site-header', header__skip_target: 'main' },
  ],
  [
    'footer',
    'footer',
    { footer__width: 'wide', footer__legal_text: 'Example' },
  ],
  ['offcanvas', 'dialog', { offcanvas__heading: 'Details' }],
])(
  '%s inherits the enclosing Container without creating its own scope',
  (name, selector, props) => {
    const child = loadTemplate('emulsify-ui-kit:' + name);
    const section = renderContainer({
      container__colorway: 'pilot-light',
      container__colorway__variation: 'dark',
      container__width: 'full',
      container__spacing: 'none',
      container__content: child.render(props),
    });
    expect(section.dataset.componentColorway).toBe('pilot-light dark');
    expect(
      section.querySelector(selector).closest('[data-component-colorway]'),
    ).toBe(section);
    expect(section.querySelector('[data-component-colorway]')).toBeNull();
  },
);

test('keeps a nested selection independent of its parent and sibling', () => {
  const inner = template.render({
    container__colorway: 'blue-plate',
    container__colorway__variation: 'dark',
  });
  const sibling = template.render({ container__show_background: true });
  const section = renderContainer({
    container__colorway: 'sea-salt',
    container__content: inner + sibling,
  });
  const [selected, inherited] = section.querySelectorAll('.js-container');
  expect(section.dataset.componentColorway).toBe('sea-salt light');
  expect(selected.dataset.componentColorway).toBe('blue-plate dark');
  expect(inherited.dataset.componentColorway).toBeUndefined();
  expect(inherited.closest('[data-component-colorway]')).toBe(section);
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
