/**
 * @file Checks Action Menu focus handoff and fallback popover geometry.
 */

import once from '../../../node_modules/@drupal/once/src/once.js';

const { jest } = import.meta;
const frames = new Map();
const original = {
  CSS: window.CSS,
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
  anchors = false,
  popover = true,
} = {}) {
  window.CSS = { supports: () => anchors };
  document.body.innerHTML = `
    <form><div class="js-action-menu" data-action-menu-alignment="${alignment}">
      <button type="button" class="js-action-menu__toggle" popovertarget="actions"
        style="direction: ${rtl ? 'rtl' : 'ltr'}">Actions</button>
      <ul popover="auto" class="js-action-menu__list" id="actions" style="display: block">
        <li><a href="#edit"><span>Edit</span></a></li>
        <li><button type="submit">Save</button></li>
      </ul>
    </div></form>
    <button>Next</button>`;
  const root = document.querySelector('.js-action-menu');
  const toggle = root.firstElementChild;
  const list = root.lastElementChild;
  const link = list.querySelector('a');
  const submit = list.querySelector('button');
  const next = document.body.lastElementChild;
  const viewport = { width: 320, height: 500 };
  const button = { left: 120, right: 180, width: 60, top: 20, bottom: 60 };
  const sizes = {
    offsetWidth: 140,
    offsetHeight: 160,
    clientHeight: 158,
    scrollHeight: 158,
  };
  toggle.getBoundingClientRect = jest.fn(() => button);
  Object.defineProperties(document.documentElement, {
    clientWidth: { configurable: true, get: () => viewport.width },
    clientHeight: { configurable: true, get: () => viewport.height },
  });
  for (const name of Object.keys(sizes))
    Object.defineProperty(list, name, { get: () => sizes[name] });
  // jsdom hides [popover] but has no top layer. Keep it focusable and model the state and event.
  let open = false;
  const change = (newState) => {
    list.dispatchEvent(Object.assign(new Event('beforetoggle'), { newState }));
    open = newState === 'open';
  };
  if (popover) {
    list.matches = (selector) =>
      selector === '.js-action-menu__list:popover-open' && open;
    list.hidePopover = jest.fn(() => change('closed'));
  }
  behavior.attach(root);
  return {
    root,
    toggle,
    list,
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
    css: (name) => list.style.getPropertyValue('--local-action-menu-' + name),
  };
}

test.each([
  ['left', false, '120px'],
  ['right', false, '40px'],
  ['left', true, '40px'],
  ['right', true, '120px'],
])(
  'places %s in RTL %s and follows a scrolled table',
  (alignment, rtl, left) => {
    const { open, root, button, css, toggle, list } = menu({ rtl, alignment });
    open();
    expect(css('width')).toBe('60px');
    expect(css('left')).toBe(left);
    expect(css('top')).toBe('64px');
    expect(list.hasAttribute('data-action-menu-positioned')).toBe(true);
    expect(observer.observe.mock.calls).toEqual([[toggle], [list]]);
    Object.assign(button, { left: 240, right: 300, top: 410, bottom: 450 });
    root.parentNode.dispatchEvent(new Event('scroll'));
    expect(css('left')).toBe('160px');
    expect(css('top')).toBe('246px');
    expect(list.hasAttribute('data-action-menu-above')).toBe(true);
    Object.assign(button, { left: 10, right: 70 });
    window.dispatchEvent(new Event('scroll'));
    expect(css('left')).toBe('10px');
  },
);

test('caps a long list on the roomier side and measures its full height after resizing', () => {
  const { open, button, viewport, list, sizes, css } = menu();
  sizes.scrollHeight = 999;
  Object.assign(button, { top: 275, bottom: 315 });
  open();
  expect(css('height')).toBe('267px');
  expect(css('top')).toBe('4px');
  viewport.height = 800;
  window.dispatchEvent(new Event('resize'));
  expect(css('height')).toBe('477px');
  expect(css('top')).toBe('319px');
  expect(list.hasAttribute('data-action-menu-above')).toBe(false);
  sizes.offsetWidth = 312;
  observer.resize();
  expect(css('left')).toBe('4px');
});

test('leaves placement to CSS anchors and never handles Escape or arrows', () => {
  const { open, toggle, list } = menu({ anchors: true });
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
  expect(list.hidePopover).not.toHaveBeenCalled();
  expect(observer).toBeUndefined();
});

test('lets Tab move between choices and past either end without stealing focus', () => {
  const { open, toggle, link, submit, next, list } = menu();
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
  tab(toggle, link);
  tab(link, submit);
  expect(list.hidePopover).not.toHaveBeenCalled();
  tab(submit, next);
  expect(list.hidePopover).toHaveBeenCalledTimes(1);
  open();
  tab(link, toggle, true);
  expect(list.hidePopover).toHaveBeenCalledTimes(2);
});

test('returns focus before a nested link handler and preserves form submission', () => {
  const { open, toggle, link, submit, list } = menu();
  const handler = jest.fn((event) => {
    expect(document.activeElement).toBe(toggle);
    expect(list.matches('.js-action-menu__list:popover-open')).toBe(false);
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
  expect(list.hidePopover).toHaveBeenCalledTimes(2);
});

test('leaves inline fallback actions and disabled items alone', () => {
  const { link, toggle } = menu({ popover: false });
  link.focus();
  link.firstElementChild.click();
  expect(document.activeElement).toBe(link);
  expect(toggle.getBoundingClientRect).not.toHaveBeenCalled();
  const supported = menu();
  supported.open();
  supported.list.click();
  supported.link.setAttribute('aria-disabled', 'true');
  supported.link.click();
  expect(supported.list.hidePopover).not.toHaveBeenCalled();
});

test('tracks only open popovers, releases on unload and reattaches once', () => {
  const { root, open, toggle, list, link, css } = menu();
  behavior.attach(document);
  open();
  list.hidePopover();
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
  expect(list.hasAttribute('data-action-menu-positioned')).toBe(false);
  behavior.attach(document);
  open();
  link.click();
  expect(list.hidePopover).toHaveBeenCalledTimes(3);
});
