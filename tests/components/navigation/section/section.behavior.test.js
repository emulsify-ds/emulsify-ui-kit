/**
 * @file Verifies the responsive section toggle with the real Base and CTA behaviors.
 */

import once from '../../../../node_modules/@drupal/once/src/once.js';

import { createTwigTestRenderer } from '../../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:section');
const originalResizeObserver = globalThis.ResizeObserver;
const observers = [];

const items = [
  { title: 'Overview', url: '/learn' },
  { title: 'Courses', url: '/learn/courses', current: true },
];

function render(width, sectionItems = items) {
  document.body.innerHTML = template.render({
    section__id: 'learning-nav',
    section__items: sectionItems,
  });
  const menu = document.querySelector('.js-section');
  const toggle = menu.querySelector(':scope > .js-menu__toggle');
  const panel = menu.querySelector(':scope > .js-menu__root-panel');
  let available = width;
  Object.defineProperty(menu, 'clientWidth', { get: () => available });

  return {
    menu,
    toggle,
    panel,
    current: panel.querySelector('[aria-current="page"]'),
    resize(nextWidth) {
      available = nextWidth;
      observers.find((observer) => observer.menu === menu)?.callback();
    },
  };
}

function attach(menu, ctaFirst) {
  const { emulsifyCta, emulsifyMenu, emulsifySection } = Drupal.behaviors;
  emulsifyMenu.attach(menu);
  if (ctaFirst) emulsifyCta.attach(menu);
  emulsifySection.attach(menu);
  if (!ctaFirst) emulsifyCta.attach(menu);
}

function expectState(toggle, panel, { expanded, toggleHidden }) {
  expect(panel.hidden).toBe(!expanded);
  expect(toggle.getAttribute('aria-expanded')).toBe(String(expanded));
  expect(toggle.hidden).toBe(toggleHidden);
}

function unload(context) {
  const { emulsifyCta, emulsifyMenu, emulsifySection } = Drupal.behaviors;
  for (const behavior of [emulsifyCta, emulsifyMenu, emulsifySection]) {
    behavior.detach(context, {}, 'unload');
  }
}

beforeAll(async () => {
  window.Drupal = { behaviors: {} };
  window.once = once;
  await import('../../../../src/components/cta/cta.js');
  await import('../../../../src/components/navigation/base/base.js');
  await import('../../../../src/components/navigation/section/section.js');
});

beforeEach(() => {
  globalThis.ResizeObserver = class {
    constructor(callback) {
      this.callback = callback;
      observers.push(this);
    }

    observe(menu) {
      this.menu = menu;
    }

    disconnect() {
      this.disconnected = true;
    }
  };
});

afterEach(() => {
  unload(document);
  observers.length = 0;
  globalThis.ResizeObserver = originalResizeObserver;
  document.body.replaceChildren();
});

afterAll(() => {
  delete window.Drupal;
  delete window.once;
});

test.each([
  [true, 320],
  [false, 320],
  [true, 360],
  [false, 360],
])('synchronizes CTA-first %s at width %d', (ctaFirst, width) => {
  const { menu, toggle, panel } = render(width);
  expectState(toggle, panel, { expanded: true, toggleHidden: true });

  attach(menu, ctaFirst);
  const wide = width >= 360;

  expect(menu.dataset.sectionMode).toBe(wide ? 'wide' : 'compact');
  expectState(toggle, panel, { expanded: wide, toggleHidden: wide });
  expect(observers.map((observer) => observer.menu)).toEqual([menu]);
});

test('reflows both toggle states and moves focus when a control becomes hidden', () => {
  const { menu, toggle, panel, current, resize } = render(320);
  attach(menu, false);
  toggle.focus();

  // Expand to wide while closed.
  resize(500);
  expectState(toggle, panel, { expanded: true, toggleHidden: true });
  expect(document.activeElement).toBe(current);

  // Going compact closes the panel and preserves focus.
  resize(359);
  expectState(toggle, panel, { expanded: false, toggleHidden: false });
  expect(document.activeElement).toBe(toggle);

  // Width changes within compact preserve the reader's choice.
  toggle.click();
  resize(340);
  expectState(toggle, panel, { expanded: true, toggleHidden: false });

  // Expand to wide while open with a link focused.
  current.focus();
  resize(360);
  expectState(toggle, panel, { expanded: true, toggleHidden: true });
  expect(document.activeElement).toBe(current);
});

test('Base owns Escape and focus leaving the compact menu', () => {
  const { menu, toggle, panel, current, resize } = render(320);
  document.body.insertAdjacentHTML('beforeend', '<button>Continue</button>');
  const outside = document.body.lastElementChild;
  attach(menu, true);

  toggle.click();
  current.focus();
  const escape = new KeyboardEvent('keydown', {
    key: 'Escape',
    bubbles: true,
    cancelable: true,
  });
  current.dispatchEvent(escape);
  expect(escape.defaultPrevented).toBe(true);
  expect(document.activeElement).toBe(toggle);
  expectState(toggle, panel, { expanded: false, toggleHidden: false });

  toggle.click();
  current.focus();
  outside.focus();
  expectState(toggle, panel, { expanded: false, toggleHidden: false });

  resize(500);
  current.focus();
  outside.focus();
  expectState(toggle, panel, { expanded: true, toggleHidden: true });
});

test('focus falls back to the landmark if the wide menu has no destination', () => {
  const { menu, toggle, panel, resize } = render(320, [{ title: 'Overview' }]);
  attach(menu, true);
  toggle.focus();
  resize(500);
  expectState(toggle, panel, { expanded: true, toggleHidden: true });
  expect(document.activeElement).toBe(menu);
});

test.each([true, false])(
  'leaves links accessible without ResizeObserver with CTA-first %s',
  (ctaFirst) => {
    delete globalThis.ResizeObserver;
    const { menu, toggle, panel } = render(320);
    attach(menu, ctaFirst);

    expect(menu.dataset.sectionMode).toBe('wide');
    expectState(toggle, panel, { expanded: true, toggleHidden: true });
    expect(observers).toHaveLength(0);
  },
);

test('disconnects once on unload and restores the server state before reattachment', () => {
  const { menu, toggle, panel } = render(320);
  attach(menu, true);
  attach(menu, true);
  expect(observers).toHaveLength(1);

  Drupal.behaviors.emulsifySection.detach(panel, {}, 'unload');
  Drupal.behaviors.emulsifySection.detach(menu, {}, 'serialize');
  expect(observers[0].disconnected).toBeUndefined();

  unload(menu);
  expect(observers[0].disconnected).toBe(true);
  expect(menu.dataset.sectionMode).toBeUndefined();
  expectState(toggle, panel, { expanded: true, toggleHidden: true });
  expect(once.filter('emulsify-section', [menu])).toHaveLength(0);

  attach(menu, false);
  expect(observers).toHaveLength(2);
  expectState(toggle, panel, { expanded: false, toggleHidden: false });
});
