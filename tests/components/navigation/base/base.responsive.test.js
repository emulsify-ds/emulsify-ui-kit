/**
 * @file Verifies responsive root placement and persistent branch state in Base.
 */

import once from '../../../../node_modules/@drupal/once/src/once.js';

import { createTwigTestRenderer } from '../../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:base');
const originalResizeObserver = globalThis.ResizeObserver;
const observers = [];

const items = [
  { title: 'Overview', url: '/learn' },
  { title: 'Courses', url: '/learn/courses', current: true },
];

function render(width, props = {}) {
  document.body.innerHTML = template.render({
    base__id: 'learning-nav',
    base__items: items,
    base__collapse_menu: true,
    base__compact_width: 360,
    ...props,
  });
  const menu = document.querySelector('.js-menu');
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
  const { emulsifyCta, emulsifyMenu } = Drupal.behaviors;
  if (ctaFirst) emulsifyCta.attach(menu);
  emulsifyMenu.attach(menu);
  if (!ctaFirst) emulsifyCta.attach(menu);
}

function expectState(toggle, panel, { expanded, toggleHidden }) {
  expect(panel.hidden).toBe(!expanded);
  expect(toggle.getAttribute('aria-expanded')).toBe(String(expanded));
  expect(toggle.hidden).toBe(toggleHidden);
}

function unload(context) {
  const { emulsifyCta, emulsifyMenu } = Drupal.behaviors;
  for (const behavior of [emulsifyCta, emulsifyMenu]) {
    behavior.detach(context, {}, 'unload');
  }
}

beforeAll(async () => {
  window.Drupal = { behaviors: {} };
  window.once = once;
  await import('../../../../src/components/cta/cta.js');
  await import('../../../../src/components/navigation/base/base.js');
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

  expect(menu.dataset.menuResponsiveMode).toBe(wide ? 'wide' : 'compact');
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

test.each([true, false])(
  'keeps a departing panel inert until reopen or unload with CTA-first %s',
  (ctaFirst) => {
    const { menu, toggle, panel, resize } = render(320);
    attach(menu, ctaFirst);
    expect(panel.inert).toBeFalsy();
    toggle.click();
    toggle.click();
    expect(panel.inert).toBe(true);
    resize(500);
    expect(panel.inert).toBe(false);
    resize(320);
    expect(panel.inert).toBe(true);
    unload(menu);
    expect(panel.inert).toBe(false);
  },
);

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
  const { menu, toggle, panel, resize } = render(320, {
    base__items: [{ title: 'Overview' }],
  });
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

    expect(menu.dataset.menuResponsiveMode).toBe('wide');
    expectState(toggle, panel, { expanded: true, toggleHidden: true });
    expect(observers).toHaveLength(0);
  },
);

test('disconnects once on unload and restores the server state before reattachment', () => {
  const { menu, toggle, panel } = render(320);
  attach(menu, true);
  attach(menu, true);
  expect(observers).toHaveLength(1);

  Drupal.behaviors.emulsifyMenu.detach(panel, {}, 'unload');
  Drupal.behaviors.emulsifyMenu.detach(menu, {}, 'serialize');
  expect(observers[0].disconnected).toBeUndefined();

  unload(menu);
  expect(observers[0].disconnected).toBe(true);
  expect(menu.dataset.menuResponsiveMode).toBeUndefined();
  expectState(toggle, panel, { expanded: true, toggleHidden: true });
  expect(once.filter('emulsify-menu', [menu])).toHaveLength(0);

  attach(menu, false);
  expect(observers).toHaveLength(2);
  expectState(toggle, panel, { expanded: false, toggleHidden: false });
});

const tree = [
  items[0],
  {
    title: 'Classes',
    url: '/learn/classes',
    children: [{ title: 'Courses', below: [items[1]] }],
  },
  {
    title: 'Workshops',
    url: '/workshops',
    below: [{ title: 'Schedule', url: '/workshops/schedule' }],
  },
];

function renderBranches(width, props = {}) {
  const root = render(width, {
    base__collapse_submenus: true,
    base__submenu_start: 'active-trail',
    base__items: tree,
    ...props,
  });
  const branches = [...root.panel.querySelectorAll('.js-menu__toggle')];
  const panels = branches.map((toggle) =>
    document.getElementById(toggle.getAttribute('aria-controls')),
  );
  return { ...root, branches, panels };
}

test.each([true, false])(
  'opens only the current branch and preserves manual choices with CTA-first %s',
  (ctaFirst) => {
    const { menu, toggle, panel, branches, panels, current, resize } =
      renderBranches(320);
    const [parent, child, other] = branches;
    const [parentPanel, childPanel, otherPanel] = panels;
    document.body.insertAdjacentHTML('beforeend', '<button>Continue</button>');
    const outside = document.body.lastElementChild;
    attach(menu, ctaFirst);

    expectState(toggle, panel, { expanded: false, toggleHidden: false });
    expectState(parent, parentPanel, { expanded: true, toggleHidden: false });
    expectState(child, childPanel, { expanded: true, toggleHidden: false });
    expectState(other, otherPanel, { expanded: false, toggleHidden: false });
    toggle.click();
    expectState(toggle, panel, { expanded: true, toggleHidden: false });

    other.click();
    expectState(other, otherPanel, { expanded: true, toggleHidden: false });
    parent.click();
    expectState(parent, parentPanel, { expanded: false, toggleHidden: false });
    expectState(child, childPanel, { expanded: true, toggleHidden: false });
    parent.click();
    current.focus();
    const escape = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });
    current.dispatchEvent(escape);
    expect(escape.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(child);
    expectState(child, childPanel, { expanded: false, toggleHidden: false });
    expectState(parent, parentPanel, { expanded: true, toggleHidden: false });

    outside.focus();
    expectState(toggle, panel, { expanded: false, toggleHidden: false });
    toggle.click();
    expectState(parent, parentPanel, { expanded: true, toggleHidden: false });
    expectState(child, childPanel, { expanded: false, toggleHidden: false });
    expectState(other, otherPanel, { expanded: true, toggleHidden: false });

    // The current destination is in a closed branch, so focus the first exposed link.
    toggle.focus();
    resize(500);
    expectState(toggle, panel, { expanded: true, toggleHidden: true });
    expect(document.activeElement).toBe(panel.querySelector('.js-menu__link'));
    outside.focus();
    expectState(parent, parentPanel, { expanded: true, toggleHidden: false });
    expectState(child, childPanel, { expanded: false, toggleHidden: false });
    expectState(other, otherPanel, { expanded: true, toggleHidden: false });
  },
);

test('starts active-trail disclosures open without opting into responsive root mode', () => {
  const { menu, toggle, panel, branches, panels } = renderBranches(820, {
    base__compact_width: null,
  });
  attach(menu, false);
  expect(observers).toHaveLength(0);
  expect(menu.dataset.menuResponsiveMode).toBeUndefined();
  expectState(toggle, panel, { expanded: false, toggleHidden: false });
  expect(
    branches.map((branch) => branch.getAttribute('aria-expanded')),
  ).toEqual(['true', 'true', 'false']);
  expect(panels.map(({ hidden }) => hidden)).toEqual([false, false, true]);
});

test.each(['current', 'is_active', 'in_active_trail'])(
  'opens the submenu of a page marked %s',
  (marker) => {
    const { menu, branches, panels } = renderBranches(820, {
      base__items: [
        {
          title: 'Group',
          url: '/group',
          [marker]: true,
          children: [{ title: 'Child', url: '/group/child' }],
        },
        tree[2],
      ],
    });
    attach(menu, false);
    expectState(branches[0], panels[0], {
      expanded: true,
      toggleHidden: false,
    });
    expectState(branches[1], panels[1], {
      expanded: false,
      toggleHidden: false,
    });
  },
);
