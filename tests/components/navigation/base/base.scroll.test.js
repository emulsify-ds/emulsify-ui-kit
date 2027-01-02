/**
 * @file Verifies the scroll controls and focus behavior of opted-in menus.
 */

import once from '../../../../node_modules/@drupal/once/src/once.js';

const observers = [];
const frames = new Map();
const original = {
  ResizeObserver: window.ResizeObserver,
  requestAnimationFrame: window.requestAnimationFrame,
  cancelAnimationFrame: window.cancelAnimationFrame,
  matchMedia: window.matchMedia,
};
let frameId = 0;
let reduceMotion;

function flush() {
  const callbacks = [...frames.values()];
  frames.clear();
  for (const callback of callbacks) callback();
}

function render({ start = 'start', rtl = false, width = 200 } = {}) {
  document.body.innerHTML = `
    <nav class="js-menu" data-menu-scroll-start="${start}">
      <div>
        <button class="js-menu__scroll" data-menu-scroll="previous"
          aria-disabled="true" disabled hidden>Previous</button>
        <div class="js-menu__scroller" dir="${rtl ? 'rtl' : 'ltr'}">
          <ol>
            ${Array.from(
              { length: 6 },
              (_, index) =>
                `<li><a href="#item-${index}">Item ${index + 1}</a></li>`,
            ).join('')}
          </ol>
        </div>
        <button class="js-menu__scroll" data-menu-scroll="next"
          aria-disabled="true" disabled hidden>Next</button>
      </div>
    </nav>
    <button class="continue">Continue</button>
  `;
  const menu = document.querySelector('.js-menu');
  const scroller = menu.querySelector('.js-menu__scroller');
  scroller.style.direction = rtl ? 'rtl' : 'ltr';
  const list = scroller.firstElementChild;
  const links = [...list.querySelectorAll('a')];
  const [previous, next] = menu.querySelectorAll('.js-menu__scroll');
  const sign = rtl ? -1 : 1;
  const scrolls = [];
  let available = width;
  let contentWidth = 600;
  Object.defineProperties(scroller, {
    clientWidth: { get: () => available },
    scrollWidth: { get: () => Math.max(available, contentWidth) },
  });
  scroller.getBoundingClientRect = () => ({ left: 0, right: available });

  function move(pos) {
    scroller.scrollLeft = pos === 0 ? 0 : sign * pos;
    scroller.dispatchEvent(new Event('scroll'));
  }

  scroller.scrollTo = ({ left, behavior }) => {
    if (menu.dataset.menuScrollState === 'none') return;
    scrolls.push({ left, behavior });
    move(Math.abs(left));
  };

  for (const button of [previous, next]) {
    Object.defineProperty(button, 'offsetWidth', {
      get: () => (button.hidden ? 0 : 40),
    });
  }

  links.forEach((link, index) => {
    function rect() {
      const startEdge = index * 100 - sign * scroller.scrollLeft;
      const endEdge = startEdge + 100;
      return rtl
        ? { left: available - endEdge, right: available - startEdge }
        : { left: startEdge, right: endEdge };
    }
    link.getBoundingClientRect = rect;
    link.parentElement.getBoundingClientRect = rect;
  });

  return {
    menu,
    scroller,
    list,
    links,
    previous,
    next,
    scrolls,
    move,
    resize(value) {
      available = value;
      const max = Math.max(0, contentWidth - value);
      scroller.scrollLeft = sign * Math.min(Math.abs(scroller.scrollLeft), max);
      observers.at(-1).callback();
    },
    expandContent(value) {
      contentWidth = value;
      observers.at(-1).callback();
    },
  };
}

function behavior() {
  return Drupal.behaviors.emulsifyMenu;
}

function attach(menu) {
  behavior().attach(menu);
  flush();
}

beforeAll(async () => {
  window.Drupal = { behaviors: {} };
  window.once = once;
  await import('../../../../src/components/navigation/base/base.js');
});

beforeEach(() => {
  window.ResizeObserver = class {
    constructor(callback) {
      this.callback = callback;
      this.targets = new Set();
      observers.push(this);
    }

    observe(target) {
      this.targets.add(target);
    }

    disconnect() {
      this.targets.clear();
    }
  };
  window.requestAnimationFrame = (callback) => {
    frameId += 1;
    frames.set(frameId, callback);
    return frameId;
  };
  window.cancelAnimationFrame = (id) => frames.delete(id);
  window.matchMedia = () => ({ matches: reduceMotion });
  reduceMotion = false;
});

afterEach(() => {
  behavior().detach(document, {}, 'unload');
  observers.length = 0;
  frames.clear();
  Object.assign(window, original);
  document.body.replaceChildren();
});

afterAll(() => {
  delete window.Drupal;
  delete window.once;
});

test('measures both ends and coalesces scroll and resize updates', () => {
  const { menu, next, previous, move, resize, scroller, list } = render({
    width: 0,
  });
  expect(previous.hidden).toBe(true);
  attach(menu);
  expect(menu.hasAttribute('data-menu-scroll-state')).toBe(false);
  expect([...observers[0].targets]).toEqual([scroller, list]);
  resize(200);
  flush();
  expect(menu.dataset.menuScrollState).toBe('end');
  expect(previous.disabled).toBe(true);
  expect(next.disabled).toBe(false);
  expect(next.hidden).toBe(false);

  move(90);
  move(100);
  resize(200);
  expect(frames.size).toBe(1);
  flush();
  expect(menu.dataset.menuScrollState).toBe('both');

  move(399.6);
  flush();
  expect(menu.dataset.menuScrollState).toBe('start');
  expect(next.disabled).toBe(true);

  resize(650);
  flush();
  expect(menu.dataset.menuScrollState).toBe('none');
  expect(previous.disabled).toBe(true);
  expect(next.disabled).toBe(true);
});

test('keeps the focused button at a boundary until focus moves away', () => {
  const { menu, next, move, scrolls } = render();
  attach(menu);
  next.focus();
  move(400);
  flush();
  expect(menu.dataset.menuScrollState).toBe('start');
  expect(document.activeElement).toBe(next);
  expect(next.disabled).toBe(false);
  expect(next.getAttribute('aria-disabled')).toBe('true');

  next.click();
  expect(scrolls).toHaveLength(0);
  document.querySelector('.continue').focus();
  flush();
  expect(next.disabled).toBe(true);
});

test.each([
  [false, 1],
  [true, -1],
])(
  'starts at the inline end and advances item by item (RTL %s)',
  (rtl, sign) => {
    const { menu, next, previous, scrolls, scroller } = render({
      start: 'end',
      rtl,
    });
    attach(menu);
    expect(scrolls).toEqual([{ left: sign * 400, behavior: 'instant' }]);
    expect(menu.dataset.menuScrollState).toBe('start');
    expect(scroller.parentElement.dataset.menuScrollDirection).toBe(
      rtl ? 'rtl' : 'ltr',
    );

    previous.click();
    flush();
    previous.click();
    flush();
    next.click();
    flush();
    expect(scrolls.slice(1)).toEqual([
      { left: sign * 360, behavior: 'smooth' },
      { left: sign * 260, behavior: 'smooth' },
      { left: sign * 340, behavior: 'smooth' },
    ]);
    expect(scroller.scrollLeft).toBe(sign * 340);
  },
);

test('falls back to three quarters of the viewport and honors reduced motion', () => {
  const { menu, next, list, scrolls } = render();
  attach(menu);
  // Overflow comes from trailing content with no item outside the clear area.
  for (const item of list.children) {
    item.getBoundingClientRect = () => ({ left: 30, right: 130 });
  }
  reduceMotion = true;
  next.click();
  expect(scrolls).toEqual([{ left: 150, behavior: 'instant' }]);
});

test('preserves the inline end when content grows until the reader moves away', () => {
  const { menu, scroller, expandContent, move, scrolls } = render({
    start: 'end',
  });
  attach(menu);
  expect(scroller.scrollLeft).toBe(400);

  expandContent(650);
  flush();
  expect(scrolls.at(-1)).toEqual({ left: 450, behavior: 'instant' });
  expect(menu.dataset.menuScrollState).toBe('start');

  move(410);
  expandContent(700);
  flush();
  expect(scroller.scrollLeft).toBe(410);
  expect(menu.dataset.menuScrollState).toBe('both');
});

test('restores scrolling when a fitting row with an end preference narrows', () => {
  const { menu, scroller, resize } = render({ start: 'end', width: 650 });
  attach(menu);
  expect(menu.dataset.menuScrollState).toBe('none');
  expect(scroller.scrollLeft).toBe(0);

  resize(200);
  flush();
  expect(scroller.scrollLeft).toBe(400);
  expect(menu.dataset.menuScrollState).toBe('start');
});

test.each([
  [false, 1],
  [true, -1],
])(
  'keeps focused and requested links clear of the controls (RTL %s)',
  (rtl, sign) => {
    const { menu, links, scrolls } = render({ rtl });
    attach(menu);
    links[1].focus();
    flush();
    expect(scrolls.at(-1)).toEqual({ left: sign * 40, behavior: 'instant' });
    expect(document.activeElement).toBe(links[1]);

    links[0].focus();
    flush();
    expect(menu.dataset.menuScrollState).toBe('end');
    expect(document.activeElement).toBe(links[0]);

    links[4].dispatchEvent(new CustomEvent('emulsify:menu-reveal'));
    flush();
    expect(scrolls.at(-1)).toEqual({ left: sign * 340, behavior: 'instant' });
    expect(document.activeElement).toBe(links[0]);
  },
);

test.each([false, true])(
  'keeps the current page visible after fonts load until the reader scrolls (RTL %s)',
  (rtl) => {
    const { menu, links, scroller, move, expandContent, resize } = render({
      rtl,
    });
    const current = links[4];
    current.classList.add('js-menu__link');
    current.setAttribute('aria-current', rtl ? 'true' : 'page');
    attach(menu);
    expect(Math.abs(scroller.scrollLeft)).toBe(340);

    // A font swap expands the links before this one by ten pixels.
    const rect = current.getBoundingClientRect;
    const offset = rtl ? -10 : 10;
    current.getBoundingClientRect = () => ({
      left: rect().left + offset,
      right: rect().right + offset,
    });
    expandContent(610);
    flush();
    expect(Math.abs(scroller.scrollLeft)).toBe(350);

    // A wider viewport clamps scrollLeft to zero without reader input.
    resize(800);
    flush();
    resize(200);
    flush();
    expect(Math.abs(scroller.scrollLeft)).toBe(350);

    move(100);
    flush();
    expandContent(620);
    flush();
    expect(Math.abs(scroller.scrollLeft)).toBe(100);
  },
);

test('observes a replaced list and resets the row on unload', () => {
  const { menu, scroller, list, next } = render({ start: 'end' });
  attach(menu);
  behavior().attach(menu);
  flush();
  expect(observers).toHaveLength(1);

  behavior().detach(list, {}, 'unload');
  const replacement = list.cloneNode(true);
  list.replaceWith(replacement);
  behavior().attach(replacement);
  flush();
  expect([...observers[0].targets]).toEqual([scroller, replacement]);
  expect(menu.dataset.menuScrollState).toBe('start');

  next.dispatchEvent(new Event('focusout', { bubbles: true }));
  expect(frames.size).toBe(1);
  behavior().detach(menu, {}, 'unload');
  expect(observers[0].targets.size).toBe(0);
  expect(frames.size).toBe(0);
  expect(once.filter('emulsify-menu', [menu])).toHaveLength(0);
  expect(menu.hasAttribute('data-menu-scroll-state')).toBe(false);
  expect(
    scroller.parentElement.hasAttribute('data-menu-scroll-direction'),
  ).toBe(false);
  expect(next.hidden).toBe(true);
  expect(next.disabled).toBe(true);
  expect(next.getAttribute('aria-disabled')).toBe('true');

  attach(menu);
  expect(observers).toHaveLength(2);
  expect(next.hidden).toBe(false);
});

test('updates a replaced control without resetting the row position', () => {
  const { menu, previous, move, scroller } = render();
  attach(menu);
  move(150);
  flush();

  behavior().detach(previous, {}, 'unload');
  const fresh = previous.cloneNode(true);
  fresh.hidden = true;
  fresh.disabled = true;
  previous.replaceWith(fresh);
  behavior().attach(fresh);
  flush();

  expect(fresh.hidden).toBe(false);
  expect(fresh.disabled).toBe(false);
  expect(menu.dataset.menuScrollState).toBe('both');
  expect(scroller.scrollLeft).toBe(150);
});
