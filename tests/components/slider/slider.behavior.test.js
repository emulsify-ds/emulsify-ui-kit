/**
 * @file Verifies native Slider scrolling, feedback, rotation, and teardown.
 */

import once from '../../../node_modules/@drupal/once/src/once.js';

const { jest } = import.meta;
globalThis.Drupal = { behaviors: {} };
globalThis.once = once;
await import('../../../src/components/slider/slider.js');
const behavior = Drupal.behaviors.emulsifySlider;
const originalResizeObserver = window.ResizeObserver;
const originalMatchMedia = window.matchMedia;
const originalCss = window.CSS;
let motion;
let resize;
let visibility;

function renderSlider({
  arrows = true,
  pager = 'none',
  authored = true,
  autoplay = false,
  loop = false,
  count = 5,
  perView = 1,
  rtl = false,
  scrollend = true,
  attach = true,
} = {}) {
  const root = document.createElement('div');
  root.className = 'js-slider';
  root.innerHTML = `
    <div class="js-slider__slider" data-slider-pager="${pager}" data-slider-loop="${loop}"
      data-slider-autoplay="${autoplay}" data-slider-autoplay-delay="5000"
      data-slider-status-label="Item @current of @total" data-slider-keyboard-label="Use arrow keys">
      ${arrows ? `<button class="js-slider__previous"${!loop || count < 3 ? ' disabled' : ''}>Previous</button><button class="js-slider__next">Next</button>` : ''}
      <div id="track" class="js-slider__viewport" tabindex="0" role="group" aria-label="Use arrow keys" style="direction:${rtl ? 'rtl' : 'ltr'}">
        <div class="js-slider__track">${'<div class="js-slider__slide"></div>'.repeat(count)}</div>
      </div>
      ${
        pager === 'none'
          ? ''
          : `<div class="js-slider__pager" data-slider-dot-class="js-slider__dot" data-slider-pager-label="Select @slide">
        ${pager === 'current-total' ? `<span class="js-slider__fraction-current">1</span>/<span class="js-slider__fraction-total">${count}</span>` : ''}
        ${pager === 'active-state' && authored ? Array.from({ length: count }, (_, index) => `<button type="button" class="js-slider__dot" data-slider-index="${index}" aria-label="Select ${index + 1}" aria-controls="track"${index === 0 ? ' aria-current="true"' : ''}></button>`).join('') : ''}
      </div>`
      }
      ${autoplay ? '<button class="js-slider__toggle" data-slider-playing="true">Toggle</button>' : ''}
      <span class="js-slider__status" role="status" aria-live="polite"></span>
    </div>`;
  document.body.append(root);
  const slider = root.querySelector('.js-slider__slider');
  const viewport = root.querySelector('.js-slider__viewport');
  const track = root.querySelector('.js-slider__track');
  const slides = [...track.children];
  const scrollDirection = rtl ? -1 : 1;
  const size = 100;
  const dimensions = { width: perView * size };
  Object.defineProperties(viewport, {
    onscrollend: { value: scrollend ? null : undefined },
    clientWidth: { get: () => dimensions.width },
    scrollWidth: {
      get() {
        return (
          count * size +
          (track.hasAttribute('data-slider-loop-ready')
            ? dimensions.width - size
            : 0)
        );
      },
    },
  });
  viewport.getBoundingClientRect = () => ({
    left: 0,
    right: dimensions.width,
    width: dimensions.width,
  });

  function order() {
    if (!track.hasAttribute('data-slider-loop-ready')) return slides;
    const current = track.style.getPropertyValue('--current');
    if (current === '') return slides;
    const result = [...slides];
    if (+current >= Math.max(2, count - 2)) result.push(result.shift());
    if (+current < Math.min(2, count - 2)) result.unshift(result.pop());
    return result;
  }

  for (const slide of slides) {
    slide.getBoundingClientRect = () => {
      const index = order().indexOf(slide);
      const start =
        (rtl ? dimensions.width : 0) +
        scrollDirection * index * size -
        viewport.scrollLeft;
      return {
        left: rtl ? start - size : start,
        right: rtl ? start : start + size,
        width: size,
      };
    };
  }
  viewport.scrollTo = jest.fn(({ left, behavior: scrollBehavior }) => {
    if (scrollBehavior === 'instant') viewport.scrollLeft = left;
  });
  const serverMarkup = root.innerHTML;
  if (attach) behavior.attach(root);
  return {
    root,
    slider,
    viewport,
    track,
    slides,
    dimensions,
    previous: root.querySelector('.js-slider__previous'),
    next: root.querySelector('.js-slider__next'),
    toggle: root.querySelector('.js-slider__toggle'),
    status: root.querySelector('.js-slider__status'),
    fraction: root.querySelector('.js-slider__fraction-current'),
    dots: [...root.querySelectorAll('.js-slider__dot')],
    serverMarkup,
    settle(left) {
      viewport.scrollLeft = left;
      viewport.dispatchEvent(new Event('scrollend'));
    },
  };
}

beforeEach(() => {
  motion = Object.assign(new EventTarget(), { matches: false });
  window.matchMedia = jest.fn(() => motion);
  window.CSS = { supports: () => false };
  window.ResizeObserver = class {
    constructor(callback) {
      this.observe = jest.fn();
      this.disconnect = jest.fn();
      this.callback = callback;
      resize = this;
    }
  };
  visibility = jest.spyOn(document, 'hidden', 'get').mockReturnValue(false);
});

afterEach(() => {
  behavior.detach(document, {}, 'unload');
  document.body.replaceChildren();
  jest.useRealTimers();
  jest.restoreAllMocks();
  window.ResizeObserver = originalResizeObserver;
  window.CSS = originalCss;
  window.matchMedia = originalMatchMedia;
});

test.each([true, false])(
  'uses named dots and announces only the settled slide, SSR markers %s',
  (authored) => {
    const { dots, status, viewport, settle } = renderSlider({
      pager: 'active-state',
      authored,
    });
    expect(dots.map((dot) => dot.getAttribute('aria-label'))).toEqual([
      'Select 1',
      'Select 2',
      'Select 3',
      'Select 4',
      'Select 5',
    ]);
    expect(dots[0].getAttribute('aria-controls')).toBe('track');
    expect(dots[0].getAttribute('aria-current')).toBe('true');
    expect(status.textContent).toBe('');
    dots[2].click();
    expect(viewport.scrollTo).toHaveBeenLastCalledWith({
      left: 200,
      behavior: 'auto',
    });
    expect(dots[2].getAttribute('aria-current')).toBe('true');
    expect(dots[0].hasAttribute('aria-current')).toBe(false);
    settle(100);
    expect(status.textContent).toBe('');
    settle(200);
    expect(status.textContent).toBe('Item 3 of 5');
  },
);

test('cancels a smooth scroll reversed before its first frame', () => {
  const { dots, viewport, previous, status } = renderSlider({
    pager: 'active-state',
  });
  dots[1].click();
  dots[0].focus();
  dots[0].click();
  expect(viewport.scrollTo).toHaveBeenLastCalledWith({
    left: 0,
    behavior: 'instant',
  });
  expect(dots[0].getAttribute('aria-current')).toBe('true');
  expect(previous.disabled).toBe(true);
  expect(status.textContent).toBe('');
  expect(document.activeElement).toBe(dots[0]);
});

test('moves a page from the pending target and hands focus over at the ends', () => {
  const { viewport, status, previous, next, fraction, settle } = renderSlider({
    pager: 'current-total',
    perView: 2,
  });
  expect(previous.disabled).toBe(true);
  expect(viewport.tabIndex).toBe(0);
  next.focus();
  next.click();
  expect(viewport.scrollTo).toHaveBeenLastCalledWith({
    left: 200,
    behavior: 'auto',
  });
  next.click();
  expect(viewport.scrollTo).toHaveBeenLastCalledWith({
    left: 300,
    behavior: 'auto',
  });
  settle(200);
  expect(fraction.textContent).toBe('1');
  settle(300);
  expect(status.textContent).toBe('Item 4 of 5');
  expect(fraction.textContent).toBe('4');
  expect(next.disabled).toBe(true);
  expect(document.activeElement).toBe(previous);
  previous.click();
  expect(viewport.scrollTo).toHaveBeenLastCalledWith({
    left: 100,
    behavior: 'auto',
  });
  previous.click();
  settle(0);
  expect(previous.disabled).toBe(true);
  expect(document.activeElement).toBe(next);
});

test('removes the viewport tab stop only while all slides fit', () => {
  const { viewport, dimensions } = renderSlider({ count: 2, perView: 2 });
  expect(viewport.tabIndex).toBe(-1);
  dimensions.width = 100;
  resize.callback();
  expect(viewport.tabIndex).toBe(0);
});

test('uses a debounced settle and preserves native slide keyboard input', () => {
  jest.useFakeTimers();
  const { slider, viewport, slides, status } = renderSlider({
    arrows: false,
    scrollend: false,
  });
  expect(viewport.tabIndex).toBe(0);
  expect(viewport.getAttribute('aria-label')).toBe('Use arrow keys');
  expect(viewport.hasAttribute('data-slider-keyboard-target')).toBe(true);
  expect(slider.hasAttribute('data-slider-ready')).toBe(true);
  const key = new KeyboardEvent('keydown', {
    key: 'ArrowRight',
    bubbles: true,
    cancelable: true,
  });
  slides[3].dispatchEvent(key);
  expect(key.defaultPrevented).toBe(false);
  expect(viewport.scrollTo).not.toHaveBeenCalled();
  expect(slides.every((slide) => !slide.hasAttribute('inert'))).toBe(true);
  viewport.scrollLeft = 100;
  viewport.dispatchEvent(new Event('scroll'));
  jest.advanceTimersByTime(80);
  viewport.scrollLeft = 200;
  viewport.dispatchEvent(new Event('scroll'));
  jest.advanceTimersByTime(80);
  expect(status.textContent).toBe('');
  jest.advanceTimersByTime(40);
  expect(status.textContent).toBe('Item 3 of 5');
});

test('keeps a trailing marker selected when two markers share a finite snap', () => {
  const { dots, viewport, settle, status } = renderSlider({
    pager: 'active-state',
    perView: 2,
  });
  dots[4].click();
  expect(viewport.scrollTo).toHaveBeenLastCalledWith({
    left: 300,
    behavior: 'auto',
  });
  settle(300);
  expect(dots[4].getAttribute('aria-current')).toBe('true');
  expect(status.textContent).toBe('Item 5 of 5');
  settle(300);
  expect(dots[4].getAttribute('aria-current')).toBe('true');
});

test('uses negative native positions in RTL', () => {
  const { next, viewport, settle, status } = renderSlider({ rtl: true });
  next.click();
  expect(viewport.scrollTo).toHaveBeenLastCalledWith({
    left: -100,
    behavior: 'auto',
  });
  settle(-100);
  expect(status.textContent).toBe('Item 2 of 5');
});

test('parks only end slides and compensates on a loop without cloning', () => {
  jest.useFakeTimers();
  const { previous, next, viewport, track, slides, settle, status } =
    renderSlider({ loop: true });
  expect(track.hasAttribute('data-slider-loop-ready')).toBe(true);
  expect(track.style.getPropertyValue('--children-count')).toBe('5');
  expect(viewport.scrollLeft).toBe(100);
  expect(status.textContent).toBe('');
  jest.advanceTimersByTime(32);
  previous.click();
  expect(viewport.scrollTo).toHaveBeenLastCalledWith({
    left: 0,
    behavior: 'auto',
  });
  settle(0);
  expect(track.style.getPropertyValue('--current')).toBe('4');
  expect(viewport.scrollLeft).toBe(300);
  expect(status.textContent).toBe('Item 5 of 5');
  expect([...track.children]).toEqual(slides);
  jest.advanceTimersByTime(32);
  next.click();
  expect(viewport.scrollTo).toHaveBeenLastCalledWith({
    left: 400,
    behavior: 'auto',
  });
  settle(400);
  expect(track.style.getPropertyValue('--current')).toBe('0');
  expect(viewport.scrollLeft).toBe(100);
  expect(previous.disabled).toBe(false);
  expect(next.disabled).toBe(false);
});

test('keeps the middle of a three-slide loop between its neighbors', () => {
  jest.useFakeTimers();
  const { next, viewport, track, settle, status } = renderSlider({
    loop: true,
    count: 3,
  });
  jest.advanceTimersByTime(32);
  next.click();
  expect(viewport.scrollTo).toHaveBeenLastCalledWith({
    left: 200,
    behavior: 'auto',
  });
  settle(200);
  expect(status.textContent).toBe('Item 2 of 3');
  expect(track.style.getPropertyValue('--current')).toBe('1');
  expect(viewport.scrollLeft).toBe(100);
  jest.advanceTimersByTime(32);
  next.click();
  expect(viewport.scrollTo).toHaveBeenLastCalledWith({
    left: 200,
    behavior: 'auto',
  });
  settle(200);
  expect(status.textContent).toBe('Item 3 of 3');
});

test('keeps a finite ends policy for two slides', () => {
  const { previous, next, track, settle } = renderSlider({
    loop: true,
    count: 2,
  });
  expect(track.hasAttribute('data-slider-loop-ready')).toBe(false);
  expect(previous.disabled).toBe(true);
  next.click();
  settle(100);
  expect(next.disabled).toBe(true);
});

test('temporarily uses DOM order for a looping marker and replays a queued wrap', () => {
  jest.useFakeTimers();
  const { dots, next, viewport, track, settle } = renderSlider({
    loop: true,
    pager: 'active-state',
  });
  jest.advanceTimersByTime(32);
  dots[4].click();
  expect(track.style.getPropertyValue('--current')).toBe('');
  expect(viewport.scrollLeft).toBe(0);
  expect(viewport.scrollTo).toHaveBeenLastCalledWith({
    left: 400,
    behavior: 'auto',
  });
  next.click();
  expect(viewport.scrollTo).toHaveBeenLastCalledWith({
    left: 400,
    behavior: 'auto',
  });
  expect(dots[0].getAttribute('aria-current')).toBe('true');
  settle(400);
  expect(track.style.getPropertyValue('--current')).toBe('4');
  expect(viewport.scrollLeft).toBe(300);
  expect(viewport.scrollTo).toHaveBeenLastCalledWith({
    left: 400,
    behavior: 'auto',
  });
  settle(400);
  expect(track.style.getPropertyValue('--current')).toBe('0');
});

test('holds autoplay for hover, focus, visibility, pause, and reduced motion', () => {
  jest.useFakeTimers();
  const { slider, toggle, next, viewport, status, settle } = renderSlider({
    autoplay: true,
  });
  expect(status.getAttribute('aria-live')).toBe('off');
  slider.dispatchEvent(new MouseEvent('mouseenter'));
  next.focus();
  visibility.mockReturnValue(true);
  document.dispatchEvent(new Event('visibilitychange'));
  jest.advanceTimersByTime(6000);
  expect(viewport.scrollTo).not.toHaveBeenCalled();
  expect(status.getAttribute('aria-live')).toBe('polite');
  slider.dispatchEvent(new MouseEvent('mouseleave'));
  visibility.mockReturnValue(false);
  document.dispatchEvent(new Event('visibilitychange'));
  jest.advanceTimersByTime(6000);
  expect(viewport.scrollTo).not.toHaveBeenCalled();

  next.blur();
  jest.runAllTicks();
  toggle.click();
  expect(toggle.dataset.sliderPlaying).toBe('false');
  jest.advanceTimersByTime(6000);
  expect(viewport.scrollTo).not.toHaveBeenCalled();
  toggle.click();
  jest.advanceTimersByTime(5000);
  expect(viewport.scrollTo).toHaveBeenLastCalledWith({
    left: 100,
    behavior: 'auto',
  });
  settle(100);
  expect(status.textContent).toBe('');
  motion.matches = true;
  motion.dispatchEvent(new Event('change'));
  jest.advanceTimersByTime(6000);
  expect(viewport.scrollTo).toHaveBeenCalledTimes(1);
  expect(toggle.disabled).toBe(true);
  next.click();
  expect(viewport.scrollTo).toHaveBeenLastCalledWith({
    left: 200,
    behavior: 'instant',
  });
});

test('stops automatic rotation at the finite end', () => {
  jest.useFakeTimers();
  const { viewport, toggle, settle } = renderSlider({
    autoplay: true,
    count: 2,
  });
  jest.advanceTimersByTime(5000);
  expect(viewport.scrollTo).toHaveBeenLastCalledWith({
    left: 100,
    behavior: 'auto',
  });
  settle(100);
  expect(toggle.dataset.sliderPlaying).toBe('false');
  jest.advanceTimersByTime(5000);
  expect(viewport.scrollTo).toHaveBeenCalledTimes(1);
});

test('unloads listeners and restores the initial markup and scroll position', () => {
  jest.useFakeTimers();
  const { root, slider, viewport, next, settle, serverMarkup } = renderSlider({
    autoplay: true,
    pager: 'active-state',
    authored: false,
  });
  const observer = resize;
  behavior.attach(root);
  next.click();
  settle(100);
  expect(slider.hasAttribute('data-slider-ready')).toBe(true);
  behavior.detach(root, {}, 'unload');
  expect(observer.disconnect).toHaveBeenCalledTimes(1);
  expect(root.innerHTML).toBe(serverMarkup);
  expect(viewport.scrollLeft).toBe(0);
  next.click();
  jest.advanceTimersByTime(6000);
  expect(viewport.scrollTo).toHaveBeenCalledTimes(2);
  behavior.attach(root);
  expect(slider.hasAttribute('data-slider-ready')).toBe(true);
});
