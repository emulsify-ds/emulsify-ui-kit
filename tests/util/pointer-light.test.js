/**
 * @file Verifies pointer light eligibility, frame coalescing and teardown.
 */
import { attachPointerLight } from '../../src/util/pointer-light.js';

const { jest } = import.meta;
const original = window.matchMedia;
let surface;
let owner;
let fine;
let suppressed;
let next;
let request;
let cancel;

function pointer(type, x = 30, y = 60, pointerType = 'mouse') {
  const event = new Event(type);
  Object.assign(event, { pageX: x, pageY: y, pointerId: 2, pointerType });
  surface.dispatchEvent(event);
}

function expectStatic() {
  expect(surface.hasAttribute('data-pointer-lit')).toBe(false);
  expect(surface.style.getPropertyValue('--pointer-x')).toBe('');
  expect(surface.style.getPropertyValue('--pointer-y')).toBe('');
}

beforeEach(() => {
  document.body.innerHTML = '<div data-pointer-light></div>';
  surface = document.body.firstElementChild;
  surface.getBoundingClientRect = jest.fn(() => ({
    left: 10,
    top: 20,
    width: 80,
    height: 100,
  }));
  owner = new AbortController();
  fine = Object.assign(new EventTarget(), { matches: true });
  suppressed = Object.assign(new EventTarget(), { matches: false });
  window.matchMedia = jest.fn((query) =>
    query.includes('pointer: fine') ? fine : suppressed,
  );
  request = jest
    .spyOn(window, 'requestAnimationFrame')
    .mockImplementation((callback) => {
      next = callback;
      return 0;
    });
  cancel = jest
    .spyOn(window, 'cancelAnimationFrame')
    .mockImplementation(() => {});
});

afterEach(() => {
  owner.abort();
  jest.restoreAllMocks();
  window.matchMedia = original;
  document.body.replaceChildren();
});

test('tracks only an eligible surface and measures once per entry', () => {
  attachPointerLight(surface, owner.signal);
  pointer('pointermove');
  expect(request).not.toHaveBeenCalled();
  pointer('pointerenter');
  pointer('pointermove', 70, 110);
  pointer('pointermove', 50, 45);
  expect(request).toHaveBeenCalledTimes(1);
  expectStatic();
  next();
  expect(surface.hasAttribute('data-pointer-lit')).toBe(true);
  expect(surface.style.getPropertyValue('--pointer-x')).toBe('50%');
  expect(surface.style.getPropertyValue('--pointer-y')).toBe('25%');
  pointer('pointermove', -4, 130);
  next();
  expect(surface.style.getPropertyValue('--pointer-x')).toBe('0%');
  expect(surface.style.getPropertyValue('--pointer-y')).toBe('100%');
  expect(surface.getBoundingClientRect).toHaveBeenCalledTimes(1);
  pointer('pointerleave');
  expectStatic();
  pointer('pointermove');
  expect(request).toHaveBeenCalledTimes(2);
  pointer('pointerenter');
  expect(surface.getBoundingClientRect).toHaveBeenCalledTimes(2);
});

test.each(['unmarked', 'editor', 'detached'])(
  'ignores %s targets, including late imports',
  (kind) => {
    if (kind === 'unmarked') surface.removeAttribute('data-pointer-light');
    if (kind === 'editor')
      surface.parentNode.className = 'editor-styles-wrapper';
    if (kind === 'detached') owner.abort();
    const listen = jest.spyOn(surface, 'addEventListener');
    attachPointerLight(surface, owner.signal);
    expect(listen).not.toHaveBeenCalled();
    expect(window.matchMedia).not.toHaveBeenCalled();
    document.body.removeAttribute('class');
  },
);

test('ignores touch on hybrid devices and honors live input and preference changes', () => {
  attachPointerLight(surface, owner.signal);
  pointer('pointerenter', 0, 0, 'touch');
  fine.matches = false;
  pointer('pointerenter');
  fine.matches = true;
  suppressed.matches = true;
  pointer('pointerenter');
  expect(surface.getBoundingClientRect).not.toHaveBeenCalled();
  expect(request).not.toHaveBeenCalled();
  suppressed.matches = false;
  pointer('pointerenter');
  next();
  suppressed.matches = true;
  suppressed.dispatchEvent(new Event('change'));
  expectStatic();
  pointer('pointermove');
  expect(request).toHaveBeenCalledTimes(1);
});

test.each(['pointercancel', 'pointerleave', 'keydown', 'unload'])(
  'clears the light and cancels pending work on %s',
  (reason) => {
    attachPointerLight(surface, owner.signal);
    pointer('pointerenter');
    next();
    pointer('pointermove');
    if (reason === 'unload') owner.abort();
    else if (reason === 'keydown')
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
    else pointer(reason);
    expectStatic();
    expect(cancel).toHaveBeenCalledWith(0);
    owner.abort();
    pointer('pointerenter');
    expect(request).toHaveBeenCalledTimes(2);
  },
);
