/**
 * @file Verifies Slider controls, keyboard, autoplay, and teardown.
 */

import once from '../../../node_modules/@drupal/once/src/once.js';

const { jest } = import.meta;
const construct = jest.fn();
jest.unstable_mockModule('swiper', () => ({ default: construct }));

globalThis.Drupal = { behaviors: {} };
globalThis.once = once;
await import('../../../src/components/slider/slider.js');
const behavior = Drupal.behaviors.emulsifySlider;
let motion;

function renderSlider({
  arrows = true,
  pager = 'none',
  autoplay = false,
  count = 3,
} = {}) {
  const root = document.createElement('div');
  root.className = 'js-slider';
  root.innerHTML = `
    <div class="js-slider__slider" data-slider-pager="${pager}" data-slider-loop="false"
      data-slider-autoplay="${autoplay}" data-slider-autoplay-delay="5000"
      data-slider-status-label="Item @current of @total" data-slider-keyboard-label="Use arrow keys">
      ${arrows ? '<button class="js-slider__previous" hidden>Previous</button><button class="js-slider__next" hidden>Next</button>' : ''}
      <div class="js-slider__viewport" tabindex="0" role="group" aria-label="Use arrow keys">
        <div id="track" class="js-slider__track">${'<div class="js-slider__slide swiper-slide-visible"></div>'.repeat(count)}</div>
      </div>
      ${pager === 'none' ? '' : '<div class="js-slider__pager" data-slider-dot-class="js-slider__dot" data-slider-pager-label="Select @slide" hidden></div>'}
      ${autoplay ? '<button class="js-slider__toggle" data-slider-playing="true" hidden>Toggle</button>' : ''}
      <span class="js-slider__status" role="status" aria-live="polite"></span>
    </div>`;
  document.body.append(root);
  behavior.attach(root);
  return {
    root,
    slider: root.querySelector('.js-slider__slider'),
    viewport: root.querySelector('.js-slider__viewport'),
    previous: root.querySelector('.js-slider__previous'),
    next: root.querySelector('.js-slider__next'),
    toggle: root.querySelector('.js-slider__toggle'),
    status: root.querySelector('.js-slider__status'),
    dots: [...root.querySelectorAll('.js-slider__dot')],
  };
}

beforeEach(() => {
  motion = Object.assign(new EventTarget(), { matches: false });
  window.matchMedia = jest.fn(() => motion);
  construct.mockReset();
  construct.mockImplementation((viewport, params) => {
    const events = new Map();
    const swiper = {
      params,
      realIndex: 0,
      rtlTranslate: false,
      isLocked: false,
      isBeginning: true,
      isEnd: false,
      slides: [...viewport.querySelector('.js-slider__track').children],
      autoplay: {
        running: false,
        start() {
          this.running = true;
        },
        stop() {
          this.running = false;
        },
      },
      slidePrev: jest.fn(),
      slideNext: jest.fn(),
      slideToLoop: jest.fn(),
      slideTo: jest.fn(),
      init: jest.fn(),
      destroy: jest.fn(),
      on(names, callback) {
        for (const name of names.split(' ')) events.set(name, callback);
      },
      emit(name) {
        events.get(name)?.(this);
      },
    };
    viewport.swiper = swiper;
    return swiper;
  });
});

afterEach(() => {
  behavior.detach(document, {}, 'unload');
  document.body.replaceChildren();
  jest.useRealTimers();
  jest.restoreAllMocks();
  delete window.matchMedia;
});

test('builds named slide dots and announces the settled current slide', () => {
  jest.useFakeTimers();
  const { dots, status, viewport } = renderSlider({ pager: 'active-state' });
  expect(dots.map((dot) => dot.getAttribute('aria-label'))).toEqual([
    'Select 1',
    'Select 2',
    'Select 3',
  ]);
  expect(dots[0].getAttribute('aria-controls')).toBe('track');
  expect(dots[0].getAttribute('aria-current')).toBe('true');
  expect(status.textContent).toBe('Item 1 of 3');

  dots[2].click();
  expect(viewport.swiper.slideTo).toHaveBeenCalledWith(2);
  expect(dots[2].getAttribute('aria-current')).toBe('true');
  expect(dots[0].hasAttribute('aria-current')).toBe(false);
  expect(status.textContent).toBe('Item 1 of 3');
  jest.advanceTimersByTime(400);
  expect(status.textContent).toBe('Item 3 of 3');

  viewport.swiper.params.loop = true;
  dots[1].click();
  expect(viewport.swiper.slideToLoop).toHaveBeenCalledWith(1);
});

test('hands focus to the remaining arrow at both ends', () => {
  const { previous, next, viewport } = renderSlider();
  const { swiper } = viewport;
  expect(previous.disabled).toBe(true);
  next.focus();

  swiper.isBeginning = false;
  swiper.isEnd = true;
  next.disabled = true;
  next.blur();
  swiper.emit('slideChange');
  expect(next.disabled).toBe(true);
  expect(document.activeElement).toBe(previous);

  swiper.isEnd = false;
  swiper.isBeginning = true;
  swiper.emit('slideChange');
  expect(previous.disabled).toBe(true);
  expect(document.activeElement).toBe(next);
});

test('adds a local keyboard target and keeps offscreen slides inert', () => {
  motion.matches = true;
  const { viewport, slider, toggle } = renderSlider({
    arrows: false,
    autoplay: true,
  });
  const { swiper } = viewport;
  const other = renderSlider({ arrows: false });
  expect(viewport.tabIndex).toBe(0);
  expect(viewport.hasAttribute('data-slider-keyboard-target')).toBe(true);
  expect(swiper.params.speed).toBe(0);
  expect(toggle.hidden).toBe(true);
  const key = new KeyboardEvent('keydown', {
    key: 'ArrowRight',
    bubbles: true,
    cancelable: true,
  });
  viewport.dispatchEvent(key);
  expect(key.defaultPrevented).toBe(true);
  expect(swiper.slideNext).toHaveBeenCalledTimes(1);
  expect(other.viewport.swiper.slideNext).not.toHaveBeenCalled();

  swiper.slides[1].classList.remove('swiper-slide-visible');
  swiper.emit('progress');
  expect(swiper.slides[1].hasAttribute('inert')).toBe(true);

  swiper.isLocked = true;
  swiper.emit('lock');
  expect(viewport.hasAttribute('tabindex')).toBe(false);
  expect(slider.hasAttribute('data-slider-ready')).toBe(true);
});

test('leaves arrow keys inside composed slide controls alone', () => {
  const { viewport } = renderSlider();
  const slide = viewport.querySelector('.js-slider__slide');
  const field = document.createElement('input');
  slide.append(field);
  field.focus();

  const key = new KeyboardEvent('keydown', {
    key: 'ArrowRight',
    bubbles: true,
    cancelable: true,
  });
  field.dispatchEvent(key);

  expect(key.defaultPrevented).toBe(false);
  expect(viewport.swiper.slideNext).not.toHaveBeenCalled();
});

test('autoplay waits for hover, focus, hidden-tab, and visitor holds to clear', async () => {
  const hidden = jest.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  const { slider, toggle, next, viewport, status } = renderSlider({
    autoplay: true,
  });
  const { swiper } = viewport;
  expect(swiper.autoplay.running).toBe(true);
  expect(status.getAttribute('aria-live')).toBe('off');

  slider.dispatchEvent(new MouseEvent('mouseenter'));
  next.focus();
  hidden.mockReturnValue(true);
  document.dispatchEvent(new Event('visibilitychange'));
  expect(swiper.autoplay.running).toBe(false);
  expect(status.getAttribute('aria-live')).toBe('polite');
  expect(toggle.dataset.sliderPlaying).toBe('true');

  hidden.mockReturnValue(false);
  document.dispatchEvent(new Event('visibilitychange'));
  slider.dispatchEvent(new MouseEvent('mouseleave'));
  expect(swiper.autoplay.running).toBe(false);
  next.blur();
  await Promise.resolve();
  expect(swiper.autoplay.running).toBe(true);

  toggle.click();
  expect(toggle.dataset.sliderPlaying).toBe('false');
  expect(swiper.autoplay.running).toBe(false);
  toggle.click();
  expect(swiper.autoplay.running).toBe(true);
  motion.matches = true;
  motion.dispatchEvent(new Event('change'));
  expect(swiper.autoplay.running).toBe(false);
  expect(toggle.hidden).toBe(true);
});

test('skips a single slide and restores the scroll fallback on detach', () => {
  const staticSlider = renderSlider({ count: 1 });
  expect(staticSlider.slider.hasAttribute('data-slider-static')).toBe(true);
  expect(staticSlider.viewport.hasAttribute('tabindex')).toBe(false);
  behavior.detach(staticSlider.root, {}, 'unload');
  expect(staticSlider.viewport.tabIndex).toBe(0);
  expect(construct).not.toHaveBeenCalled();

  const { root, viewport, slider, previous, next } = renderSlider();
  const { swiper } = viewport;
  behavior.attach(root);
  expect(construct).toHaveBeenCalledTimes(1);
  behavior.detach(root, {}, 'unload');
  expect(swiper.destroy).toHaveBeenCalledWith(true, true);
  expect(slider.hasAttribute('data-slider-ready')).toBe(false);
  expect([previous, next].every((button) => button.hidden)).toBe(true);
  expect(viewport.tabIndex).toBe(0);
  behavior.attach(root);
  expect(construct).toHaveBeenCalledTimes(2);
});
