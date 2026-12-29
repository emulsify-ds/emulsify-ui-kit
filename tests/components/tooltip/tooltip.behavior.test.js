/**
 * @file Exercises Tooltip timing, ARIA, dismissal and fallback placement.
 */

import once from '../../../node_modules/@drupal/once/src/once.js';

const { jest } = import.meta;
let behavior;
const native = { CSS: window.CSS, ResizeObserver: window.ResizeObserver };
const visible = new Set();

beforeAll(async () => {
  globalThis.Drupal = { behaviors: {} };
  globalThis.once = once;
  await import('../../../src/components/tooltip/tooltip.js');
  behavior = Drupal.behaviors.emulsifyTooltip;
});

beforeEach(() => {
  jest.useFakeTimers();
  window.CSS = { supports: () => false };
  window.ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
  const query = document.querySelectorAll.bind(document);
  jest
    .spyOn(document, 'querySelectorAll')
    .mockImplementation((selector) =>
      selector === ':popover-open' ? [...visible] : query(selector),
    );
  Object.defineProperties(document.documentElement, {
    clientWidth: { configurable: true, value: 320 },
    clientHeight: { configurable: true, value: 480 },
  });
});

afterEach(() => {
  behavior.detach(document, {}, 'unload');
  visible.clear();
  document.body.replaceChildren();
  delete document.documentElement.clientWidth;
  delete document.documentElement.clientHeight;
  jest.restoreAllMocks();
  jest.useRealTimers();
});

afterAll(() => {
  Object.assign(window, native);
  delete globalThis.Drupal;
  delete globalThis.once;
});

function pointer(node, type, pointerType = 'mouse') {
  node.dispatchEvent(
    Object.assign(
      new Event('pointer' + type, {
        bubbles: ['down', 'up'].includes(type),
      }),
      { pointerType },
    ),
  );
}

function escape(node) {
  const key = new KeyboardEvent('keydown', {
    key: 'Escape',
    cancelable: true,
    bubbles: true,
  });
  node.dispatchEvent(key);
  return key.defaultPrevented;
}

// jsdom does not provide a top layer. Model just the native state changes,
// leaving real light dismissal and focus navigation to test:states.
function mockPopover(panel) {
  const matches = panel.matches.bind(panel);
  panel.matches = (s) =>
    s.endsWith(':popover-open') ? visible.has(panel) : matches(s);
  const toggle = (newState) => {
    panel.dispatchEvent(Object.assign(new Event('beforetoggle'), { newState }));
    if (newState === 'open') visible.add(panel);
    else visible.delete(panel);
  };
  panel.showPopover = jest.fn(() => toggle('open'));
  panel.hidePopover = jest.fn(() => toggle('closed'));
}

function tooltip({
  trigger = '<button aria-label="Save">+</button>',
  text = 'Save',
  rich = false,
  placement = 'above',
  rtl = false,
  enabled = true,
} = {}) {
  const root = document.createElement('div');
  root.className = 'js-tooltip';
  root.dataset.tooltipType = rich ? 'rich' : 'plain';
  root.dataset.tooltipPlacement = placement;
  root.innerHTML =
    trigger +
    '<div class="js-tooltip__panel" style="display:block" popover="' +
    (rich ? 'auto' : 'hint') +
    '">' +
    text +
    '</div>';
  const panel = root.lastElementChild;
  const control = root.firstElementChild;
  control.style.direction = rtl ? 'rtl' : 'ltr';
  panel.id = 'help-' + document.body.children.length;
  const box = { left: 110, right: 150, top: 212, bottom: 252 };
  control.getBoundingClientRect = jest.fn(() => box);
  Object.defineProperties(panel, {
    offsetWidth: { value: 88 },
    offsetHeight: { value: 32 },
  });
  if (enabled) mockPopover(panel);
  document.body.append(root);
  behavior.attach(root);
  return {
    root,
    control,
    panel,
    box,
    css: (name) => panel.style.getPropertyValue('--local-tooltip-' + name),
  };
}

test.each([
  '<button aria-label="Save">+</button>',
  '<button><span aria-hidden="true">+</span> Save </button>',
  '<a href="#file"><img alt="Save"></a>',
  '<button aria-labelledby="verb">+</button>',
])('does not repeat the control name from %s', (trigger) => {
  document.body.innerHTML = '<span id="verb">Save</span>';
  const { control, panel } = tooltip({ trigger });
  expect(control.hasAttribute('aria-describedby')).toBe(false);
  expect(panel.hasAttribute('role')).toBe(false);
  expect(panel.getAttribute('aria-hidden')).toBe('true');
});

test('appends a different description once and restores it on unload', () => {
  const { root, control, panel } = tooltip({
    trigger: '<button aria-describedby="status">Save</button>',
    text: 'Saves this draft',
  });
  expect(panel.getAttribute('role')).toBe('tooltip');
  expect(control.getAttribute('aria-describedby')).toBe('status ' + panel.id);
  behavior.attach(document);
  control.focus();
  expect(panel.showPopover).toHaveBeenCalledTimes(1);
  expect(document.activeElement).toBe(control);
  expect(escape(control)).toBe(true);
  expect(visible.size).toBe(0);
  expect(escape(control)).toBe(false);
  behavior.detach(root, {}, 'move');
  expect(panel.getAttribute('role')).toBe('tooltip');
  behavior.detach(root, {}, 'unload');
  expect(control.getAttribute('aria-describedby')).toBe('status');
  expect(panel.hasAttribute('role')).toBe(false);
  behavior.attach(document);
  pointer(control, 'enter');
  behavior.detach(root, {}, 'unload');
  jest.advanceTimersByTime(500);
  expect(panel.showPopover).toHaveBeenCalledTimes(1);
});

test('waits for hover, bridges the gap and opens the next hint immediately', () => {
  const first = tooltip();
  const second = tooltip();
  pointer(first.control, 'enter');
  jest.advanceTimersByTime(499);
  expect(visible.size).toBe(0);
  jest.advanceTimersByTime(1);
  expect(visible.has(first.panel)).toBe(true);
  pointer(first.control, 'leave');
  jest.advanceTimersByTime(199);
  pointer(first.panel, 'enter');
  jest.advanceTimersByTime(500);
  expect(visible.has(first.panel)).toBe(true);
  pointer(first.panel, 'leave');
  jest.advanceTimersByTime(200);
  expect(visible.size).toBe(0);
  jest.advanceTimersByTime(299);
  pointer(second.control, 'enter');
  expect(visible.has(second.panel)).toBe(true);
  expect(second.panel.hasAttribute('data-tooltip-instant')).toBe(true);
  pointer(second.control, 'leave');
  pointer(first.control, 'enter');
  expect(visible.size).toBe(1);
  expect(visible.has(first.panel)).toBe(true);
  pointer(document.body, 'down');
  expect(visible.size).toBe(0);
  jest.advanceTimersByTime(300);
  pointer(second.control, 'enter');
  expect(visible.size).toBe(0);
});

test('activation closes a focused hint without suppressing the action', () => {
  const { control } = tooltip();
  const clicked = jest.fn();
  control.addEventListener('click', clicked);
  control.focus();
  pointer(control, 'enter');
  pointer(control, 'leave');
  jest.advanceTimersByTime(300);
  expect(visible.size).toBe(1);
  control.click();
  expect(visible.size).toBe(0);
  expect(clicked).toHaveBeenCalledTimes(1);
});

test('a long touch shows a button name, suppresses activation and expires after release', () => {
  const { control } = tooltip();
  const clicked = jest.fn();
  control.addEventListener('click', clicked);
  pointer(control, 'enter', 'touch');
  pointer(control, 'down', 'touch');
  jest.advanceTimersByTime(499);
  expect(visible.size).toBe(0);
  jest.advanceTimersByTime(1);
  expect(visible.size).toBe(1);
  pointer(control, 'up', 'touch');
  control.dispatchEvent(
    new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }),
  );
  expect(clicked).not.toHaveBeenCalled();
  jest.advanceTimersByTime(1499);
  expect(visible.size).toBe(1);
  jest.advanceTimersByTime(1);
  expect(visible.size).toBe(0);
  pointer(control, 'down', 'touch');
  pointer(control, 'cancel', 'touch');
  jest.advanceTimersByTime(500);
  expect(visible.size).toBe(0);
});

test('leaves long presses on links to the browser', () => {
  const { control } = tooltip({ trigger: '<a href="#item">Save</a>' });
  pointer(control, 'down', 'touch');
  jest.advanceTimersByTime(700);
  expect(visible.size).toBe(0);
});

test('keeps the hint readable when native light dismissal precedes touch release', () => {
  const { control, panel } = tooltip();
  pointer(control, 'down', 'touch');
  jest.advanceTimersByTime(500);
  panel.hidePopover();
  pointer(control, 'up', 'touch');
  expect(visible.has(panel)).toBe(true);
  jest.advanceTimersByTime(1500);
  expect(visible.size).toBe(0);
});

test('prevents synthetic mouse dismissal after a hold but keeps ordinary taps', () => {
  const { control, panel } = tooltip();
  for (const delay of [100, 500]) {
    pointer(control, 'down', 'touch');
    jest.advanceTimersByTime(delay);
    pointer(control, 'up', 'touch');
    const end = new Event('touchend', { cancelable: true });
    control.dispatchEvent(end);
    expect(end.defaultPrevented).toBe(delay === 500);
  }
  expect(visible.has(panel)).toBe(true);
  expect(panel.showPopover).toHaveBeenCalledTimes(1);
  expect(panel.hidePopover).not.toHaveBeenCalled();
});

test('does not reopen the name while a sibling popover is returning focus', () => {
  const { control, panel, root } = tooltip();
  behavior.detach(root, {}, 'unload');
  const card = document.createElement('div');
  card.innerHTML = '<button>Edit</button>';
  document.body.append(card);
  mockPopover(card);
  Object.defineProperty(control, 'popoverTargetElement', { value: card });
  behavior.attach(root);
  control.focus();
  expect(visible.has(panel)).toBe(true);
  card.showPopover();
  expect(visible.has(panel)).toBe(false);
  card.firstElementChild.focus();
  pointer(control, 'enter');
  jest.advanceTimersByTime(500);
  expect(visible.has(card)).toBe(true);
  expect(visible.has(panel)).toBe(false);
  card.hidePopover();
  control.focus();
  card.dispatchEvent(new Event('toggle'));
  expect(visible.size).toBe(0);
  control.blur();
  control.focus();
  expect(visible.has(panel)).toBe(true);
});

test('pressing a hovered rich disclosure pins it until dismissal', () => {
  const { control, panel } = tooltip({
    rich: true,
    text: '<button>Copy</button>',
  });
  expect(control.getAttribute('popovertarget')).toBe(panel.id);
  expect(control.getAttribute('aria-expanded')).toBe('false');
  pointer(control, 'enter');
  jest.advanceTimersByTime(500);
  expect(control.getAttribute('aria-expanded')).toBe('true');
  expect(document.activeElement).toBe(document.body);
  const press = () =>
    control.dispatchEvent(
      new MouseEvent('click', { bubbles: true, cancelable: true }),
    );
  expect(press()).toBe(false);
  pointer(control, 'leave');
  jest.advanceTimersByTime(500);
  expect(visible.has(panel)).toBe(true);
  expect(press()).toBe(true);
  const action = panel.firstElementChild;
  action.focus();
  expect(document.activeElement).toBe(action);
  const enclosing = jest.fn();
  panel.parentNode.addEventListener('keydown', enclosing);
  expect(escape(action)).toBe(true);
  expect(enclosing).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(control);
  expect(control.getAttribute('aria-expanded')).toBe('false');
});

test('leaving a dismissed control does not close its next activation', () => {
  const { control, panel } = tooltip({ rich: true });
  control.focus();
  panel.showPopover();
  escape(control);
  control.blur();
  jest.advanceTimersByTime(150);
  control.focus();
  panel.showPopover();
  jest.advanceTimersByTime(250);
  expect(visible.has(panel)).toBe(true);
  expect(control.getAttribute('aria-expanded')).toBe('true');
});

test('a native reopening cancels a pending hover dismissal', () => {
  const { control, panel } = tooltip({ rich: true });
  pointer(control, 'enter');
  jest.advanceTimersByTime(500);
  pointer(control, 'leave');
  panel.hidePopover();
  panel.showPopover();
  jest.advanceTimersByTime(250);
  expect(visible.has(panel)).toBe(true);
});

test('hover leaves unrelated auto popovers open', () => {
  const { control, panel } = tooltip({ rich: true });
  const card = document.createElement('div');
  card.setAttribute('popover', 'auto');
  visible.add(card);
  pointer(control, 'enter');
  jest.advanceTimersByTime(500);
  expect(panel.showPopover).not.toHaveBeenCalled();
  expect(visible.has(card)).toBe(true);
});

test.each([
  ['above', false, '86px', '172px', 'above'],
  ['below', false, '86px', '260px', 'below'],
  ['start', false, '14px', '216px', 'left'],
  ['start', true, '158px', '216px', 'right'],
  ['end', false, '158px', '216px', 'right'],
  ['end', true, '14px', '216px', 'left'],
])(
  'centers %s with RTL %s and flips at viewport edges',
  (placement, rtl, left, top, side) => {
    const { control, panel, box, css } = tooltip({ placement, rtl });
    control.focus();
    jest.advanceTimersByTime(20);
    expect(css('top')).toBe(top);
    expect(css('left')).toBe(left);
    expect(panel.dataset.tooltipSide).toBe(side);
    Object.assign(box, { left: 0, right: 32, top: 0, bottom: 32 });
    document.body.dispatchEvent(new Event('scroll'));
    expect(css('left')).toBe(
      ['above', 'below'].includes(placement) ? '8px' : '40px',
    );
    expect(css('top')).toBe(
      ['above', 'below'].includes(placement) ? '40px' : '8px',
    );
    Object.assign(box, { left: 292, right: 320, top: 440, bottom: 480 });
    window.dispatchEvent(new Event('resize'));
    expect(css('left')).toBe(
      ['above', 'below'].includes(placement) ? '224px' : '196px',
    );
    expect(css('top')).toBe(
      ['above', 'below'].includes(placement) ? '400px' : '440px',
    );
    escape(control);
    control.getBoundingClientRect.mockClear();
    window.dispatchEvent(new Event('resize'));
    expect(control.getBoundingClientRect).not.toHaveBeenCalled();
  },
);

test('leaves CSS anchors in charge and skips enhancement without popovers', () => {
  const plain = tooltip({ enabled: false });
  plain.control.focus();
  expect(plain.panel.hasAttribute('aria-hidden')).toBe(false);
  window.CSS.supports = () => true;
  const { control, panel, css } = tooltip();
  control.focus();
  jest.advanceTimersByTime(20);
  expect(css('top')).toBe('');
  expect(panel.hasAttribute('data-tooltip-positioned')).toBe(false);
});
