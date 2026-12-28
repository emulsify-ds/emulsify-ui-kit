/**
 * @file Checks Action Menu focus handoff and fallback popover geometry.
 */

import once from '../../../node_modules/@drupal/once/src/once.js';

const { jest } = import.meta;
const frames = new Map();
const original = {
  CSS: window.CSS,
  matchMedia: window.matchMedia,
  ResizeObserver: window.ResizeObserver,
  requestAnimationFrame: window.requestAnimationFrame,
  cancelAnimationFrame: window.cancelAnimationFrame,
};
let behavior;
let observer;

function paint() {
  const callbacks = [...frames.values()];
  frames.clear();
  for (const callback of callbacks) callback();
}

beforeAll(async () => {
  globalThis.Drupal = { behaviors: {} };
  globalThis.once = once;
  await import('../../../src/components/action-menu/action-menu.js');
  behavior = Drupal.behaviors.emulsifyActionMenu;
  window.requestAnimationFrame = (callback) => {
    const id = frames.size + 1;
    frames.set(id, callback);
    return id;
  };
  window.cancelAnimationFrame = (id) => frames.delete(id);
  window.ResizeObserver = class {
    constructor(callback) {
      observer = this;
      this.resize = callback;
    }
    observe = jest.fn();
    disconnect = jest.fn();
  };
});

afterEach(() => {
  behavior.detach(document, {}, 'unload');
  document.body.replaceChildren();
  delete document.documentElement.clientWidth;
  delete document.documentElement.clientHeight;
  frames.clear();
  observer = undefined;
});

afterAll(() => {
  Object.assign(window, original);
  delete globalThis.Drupal;
  delete globalThis.once;
});

function menu({
  rtl = false,
  alignment = 'left',
  placement = 'below',
  anchors = false,
  popover = true,
} = {}) {
  window.CSS = { supports: () => anchors };
  const viewport = { width: 768, height: 500 };
  window.matchMedia = (query) => ({
    get matches() {
      return query === '(width < 30rem)' && viewport.width < 480;
    },
  });
  document.body.innerHTML = `
    <form><div class="js-action-menu" data-action-menu-alignment="${alignment}" data-action-menu-placement="${placement}">
      <button type="button" class="js-action-menu__toggle" popovertarget="actions"
        style="direction: ${rtl ? 'rtl' : 'ltr'}">Actions</button>
      <div popover="auto" class="js-action-menu__card" id="actions" style="display: block; min-inline-size: 224px">
        <button type="button">Copy link</button>
        <ul class="js-action-menu__list">
          <li><a href="#edit"><span>Edit</span></a></li>
          <li><button type="submit">Save</button></li>
        </ul>
      </div>
    </div></form>
    <button>Next</button>`;
  const root = document.querySelector('.js-action-menu');
  const toggle = root.firstElementChild;
  const card = root.lastElementChild;
  const link = card.querySelector('a');
  const copy = card.firstElementChild;
  const list = card.lastElementChild;
  const submit = list.querySelector('button');
  const next = document.body.lastElementChild;
  const button = { left: 320, right: 380, width: 60, top: 20, bottom: 60 };
  const sizes = {
    offsetWidth: 260,
    offsetHeight: 160,
    clientHeight: 110,
    scrollHeight: 110,
  };
  toggle.getBoundingClientRect = jest.fn(() => button);
  Object.defineProperties(document.documentElement, {
    clientWidth: { configurable: true, get: () => viewport.width },
    clientHeight: { configurable: true, get: () => viewport.height },
  });
  for (const name of Object.keys(sizes))
    Object.defineProperty(name.startsWith('offset') ? card : list, name, {
      get: () => sizes[name],
    });
  // jsdom hides [popover] but has no top layer. Keep it focusable and model the state and event.
  let open = false;
  const change = (newState) => {
    card.dispatchEvent(Object.assign(new Event('beforetoggle'), { newState }));
    open = newState === 'open';
  };
  if (popover) {
    card.matches = (selector) =>
      selector === '.js-action-menu__card:popover-open' && open;
    card.hidePopover = jest.fn(() => change('closed'));
  }
  behavior.attach(root);
  return {
    root,
    toggle,
    card,
    copy,
    submit,
    link,
    next,
    button,
    sizes,
    viewport,
    open: () => {
      change('open');
      paint();
    },
    css: (name) => card.style.getPropertyValue('--local-action-menu-' + name),
  };
}

test.each([
  ['left', false, '320px'],
  ['right', false, '120px'],
  ['left', true, '120px'],
  ['right', true, '320px'],
])(
  'places %s in RTL %s and follows a scrolled table',
  (alignment, rtl, left) => {
    const { open, root, button, css, toggle, card } = menu({ rtl, alignment });
    open();
    expect(css('width')).toBe('444px');
    expect(css('left')).toBe(left);
    expect(css('top')).toBe('64px');
    expect(card.hasAttribute('data-action-menu-positioned')).toBe(true);
    expect(observer.observe.mock.calls).toEqual([[toggle], [card]]);
    Object.assign(button, { left: 690, right: 750, top: 410, bottom: 450 });
    root.parentNode.dispatchEvent(new Event('scroll'));
    expect(css('left')).toBe('490px');
    expect(css('origin')).toBe('bottom');
    expect(css('top')).toBe('246px');
    expect(card.hasAttribute('data-action-menu-above')).toBe(true);
    Object.assign(button, { left: 10, right: 70 });
    window.dispatchEvent(new Event('scroll'));
    expect(css('left')).toBe('10px');
  },
);

test.each([
  ['left', false, '388px', 'left'],
  ['right', true, '388px', 'left'],
  ['right', false, '52px', 'right'],
  ['left', true, '52px', 'right'],
])(
  'opens beside %s in RTL %s, flips up, switches side and falls back below',
  (alignment, rtl, left, origin) => {
    const { open, button, css, viewport, card } = menu({
      alignment,
      rtl,
      placement: 'beside',
    });
    open();
    expect(css('left')).toBe(left);
    expect(css('top')).toBe('13px');
    expect(css('origin')).toBe(origin);

    Object.assign(button, { top: 400, bottom: 440 });
    window.dispatchEvent(new Event('scroll'));
    expect(css('top')).toBe('276px');
    expect(css('left')).toBe(left);
    expect(css('origin')).toBe(origin);

    Object.assign(button, { left: 690, right: 750, top: 80, bottom: 120 });
    card.style.setProperty('--local-action-menu-axis', '31px');
    observer.resize();
    expect(css('left')).toBe('422px');
    expect(css('top')).toBe('69px');
    expect(css('origin')).toBe('right');

    Object.assign(button, { left: 210, right: 270 });
    viewport.width = 480;
    observer.resize();
    expect(css('top')).toBe('124px');
    expect(css('origin')).toBe('top');
  },
);

test('leaves docking to CSS, and resumes measuring on a wider viewport', () => {
  const { open, viewport, toggle, css } = menu({ placement: 'beside' });
  viewport.width = 320;
  open();
  expect(toggle.getBoundingClientRect).not.toHaveBeenCalled();
  expect(css('left')).toBe('');
  viewport.width = 768;
  observer.resize();
  expect(css('left')).toBe('388px');
});

test('caps a long list on the roomier side and measures its full height after resizing', () => {
  const { open, button, viewport, card, sizes, css } = menu();
  sizes.scrollHeight = 999;
  Object.assign(button, { top: 275, bottom: 315 });
  open();
  expect(css('height')).toBe('267px');
  expect(css('top')).toBe('4px');
  viewport.height = 800;
  window.dispatchEvent(new Event('resize'));
  expect(css('height')).toBe('477px');
  expect(css('top')).toBe('319px');
  expect(card.hasAttribute('data-action-menu-above')).toBe(false);
  viewport.width = 480;
  sizes.offsetWidth = 376;
  observer.resize();
  expect(css('left')).toBe('4px');
});

test('leaves placement to CSS anchors and never handles Escape or arrows', () => {
  const { open, toggle, card } = menu({ anchors: true });
  open();
  for (const key of ['Escape', 'ArrowDown']) {
    const event = new KeyboardEvent('keydown', {
      key,
      bubbles: true,
      cancelable: true,
    });
    toggle.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  }
  expect(toggle.getBoundingClientRect).not.toHaveBeenCalled();
  expect(card.hidePopover).not.toHaveBeenCalled();
  expect(observer).toBeUndefined();
});

test.each([
  ['end span-start', 'ltr', 'top'],
  ['start span-end', 'rtl', 'bottom'],
  ['span-start end', 'ltr', 'left'],
  ['span-end end', 'rtl', 'right'],
])(
  'follows the resolved CSS anchor edge %s in %s',
  (positionArea, direction, origin) => {
    const { open, card, css } = menu({ anchors: true });
    const styles = jest.spyOn(window, 'getComputedStyle').mockReturnValue({
      positionArea,
      direction,
      getPropertyValue: (property) => card.style.getPropertyValue(property),
    });
    try {
      open();
      expect(css('origin')).toBe(origin);
      expect(card.hasAttribute('data-action-menu-positioned')).toBe(false);
    } finally {
      styles.mockRestore();
    }
  },
);

test('refreshes a stale anchor style while preserving the placement options', () => {
  const { open, card, css } = menu({ anchors: true });
  card.style.positionTryFallbacks = 'flip-block';
  const styles = jest.spyOn(window, 'getComputedStyle').mockReturnValue({
    positionArea: 'start span-end',
    direction: 'ltr',
    getPropertyValue: () => 'top',
  });
  card.getBoundingClientRect = jest.fn(() => {
    expect(card.style.positionTryFallbacks).toBe('none');
  });
  try {
    open();
    expect(css('origin')).toBe('bottom');
    expect(card.getBoundingClientRect).toHaveBeenCalledTimes(1);
    expect(card.style.positionTryFallbacks).toBe('flip-block');
  } finally {
    styles.mockRestore();
  }
});

test('lets Tab move between choices and past either end without stealing focus', () => {
  const { open, toggle, link, submit, next, card, copy } = menu();
  function tab(from, to, shiftKey = false) {
    from.focus();
    const event = new KeyboardEvent('keydown', {
      key: 'Tab',
      shiftKey,
      bubbles: true,
      cancelable: true,
    });
    from.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    to.focus();
    paint();
    expect(document.activeElement).toBe(to);
  }
  open();
  tab(toggle, copy);
  copy.click();
  expect(document.activeElement).toBe(copy);
  expect(card.hidePopover).not.toHaveBeenCalled();
  tab(copy, link);
  tab(link, submit);
  expect(card.hidePopover).not.toHaveBeenCalled();
  tab(submit, next);
  expect(card.hidePopover).toHaveBeenCalledTimes(1);
  open();
  tab(copy, toggle, true);
  expect(card.hidePopover).toHaveBeenCalledTimes(2);
});

test('returns focus before a nested link handler and preserves form submission', () => {
  const { open, toggle, link, submit, card } = menu();
  const handler = jest.fn((event) => {
    expect(document.activeElement).toBe(toggle);
    expect(card.matches('.js-action-menu__card:popover-open')).toBe(false);
    expect(event.defaultPrevented).toBe(false);
    event.preventDefault();
  });
  link.addEventListener('click', handler);
  submit.form.addEventListener('submit', handler);
  open();
  link.focus();
  link.firstElementChild.click();
  open();
  submit.focus();
  submit.click();
  expect(handler).toHaveBeenCalledTimes(2);
  expect(card.hidePopover).toHaveBeenCalledTimes(2);
});

test('leaves inline fallback actions and disabled items alone', () => {
  const { link, toggle } = menu({ popover: false });
  link.focus();
  link.firstElementChild.click();
  expect(document.activeElement).toBe(link);
  expect(toggle.getBoundingClientRect).not.toHaveBeenCalled();
  const supported = menu();
  supported.open();
  supported.card.click();
  supported.link.setAttribute('aria-disabled', 'true');
  supported.link.click();
  expect(supported.card.hidePopover).not.toHaveBeenCalled();
});

test('tracks only open popovers, releases on unload and reattaches once', () => {
  const { root, open, toggle, card, link, css } = menu();
  behavior.attach(document);
  open();
  card.hidePopover();
  expect(observer.disconnect).toHaveBeenCalledTimes(1);
  toggle.getBoundingClientRect.mockClear();
  window.dispatchEvent(new Event('resize'));
  expect(toggle.getBoundingClientRect).not.toHaveBeenCalled();
  open();
  behavior.detach(root, {}, 'move');
  expect(observer.disconnect).not.toHaveBeenCalled();
  behavior.detach(root, {}, 'unload');
  expect(observer.disconnect).toHaveBeenCalledTimes(1);
  expect(css('height')).toBe('');
  expect(card.hasAttribute('data-action-menu-positioned')).toBe(false);
  behavior.attach(document);
  open();
  link.click();
  expect(card.hidePopover).toHaveBeenCalledTimes(3);
});
