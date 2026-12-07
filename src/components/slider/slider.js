/**
 * @file Enhances .js-slider sliders with Swiper using the js-slider__*
 * viewport, track, slide, navigation, pager, status, and autoplay hooks.
 * Reads data-slider-* settings and tracks initialization, static content,
 * readiness, keyboard focus, and the user's autoplay choice on the elements.
 * Arrow keys operate the focused slider controls and viewport. Slides keep
 * their own keyboard input. Controls hand off focus at the ends, and a status
 * region announces settled slides when autoplay is stopped.
 * Drupal.behaviors.emulsifySlider uses the emulsify-slider once key and
 * unloads Swiper, listeners, timers, and enhanced state on detach.
 */

import Swiper from 'swiper';
import { A11y, Autoplay, Navigation, Pagination } from 'swiper/modules';

const sliderSelector = '.js-slider';
const onceKey = 'emulsify-slider';
const teardown = new WeakMap();

/**
 * Finds slider roots in a behavior context, including the context itself.
 * @param {Document|DocumentFragment|Element} context - Behavior context.
 * @returns {Element[]} Slider roots to process.
 */
function rootsIn(context) {
  const roots = [...context.querySelectorAll(sliderSelector)];
  if (context.matches?.(sliderSelector)) roots.unshift(context);
  return roots;
}

/**
 * Measures the CSS gap in pixels for Swiper's spacing.
 * @param {HTMLElement} slider - Slider that supplies the gap.
 * @returns {number} Resolved inline size of the gap.
 */
function readGap(slider) {
  const probe = document.createElement('div');
  probe.style.cssText =
    'position:absolute;visibility:hidden;block-size:0;inline-size:var(--slider-gap)';
  slider.append(probe);
  const pixels = probe.getBoundingClientRect().width;
  probe.remove();
  return pixels;
}

/**
 * Updates the slider's arrows and moves stranded focus to the available arrow.
 * @param {object} swiper - Swiper's position and lock state.
 * @param {HTMLButtonElement|null} previous - Previous button.
 * @param {HTMLButtonElement|null} next - Next button.
 * @param {Element|null} lastFocused - The control that most recently held focus.
 */
function syncArrows(swiper, previous, next, lastFocused) {
  if (!previous || !next) return;
  const focused = document.activeElement;
  // Swiper can disable the focused button before this listener runs.
  const active = focused === document.body ? lastFocused : focused;

  previous.disabled =
    swiper.isLocked || (!swiper.params.loop && swiper.isBeginning);
  next.disabled = swiper.isLocked || (!swiper.params.loop && swiper.isEnd);
  previous.hidden = next.hidden = swiper.isLocked;

  if (
    !swiper.isLocked &&
    !next.disabled &&
    active === previous &&
    previous.disabled
  ) {
    next.focus({ preventScroll: true });
  } else if (
    !swiper.isLocked &&
    !previous.disabled &&
    active === next &&
    next.disabled
  ) {
    previous.focus({ preventScroll: true });
  }
}

/**
 * Creates one native pager button per slide, including slides sharing a snap.
 * @param {HTMLElement} pager - Active-state pager.
 * @param {number} total - Number of slides.
 * @param {string} trackId - Track ID used by the controls.
 * @returns {HTMLButtonElement[]} Buttons in slide order.
 */
function createDots(pager, total, trackId) {
  const buttons = [];
  for (let index = 0; index < total; index += 1) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = pager.dataset.sliderDotClass;
    button.dataset.sliderSlide = String(index);
    button.setAttribute('aria-controls', trackId);
    button.setAttribute(
      'aria-label',
      pager.dataset.sliderPagerLabel.replaceAll('@slide', String(index + 1)),
    );
    buttons.push(button);
  }
  pager.replaceChildren(...buttons);
  return buttons;
}

/**
 * Sets the active indicator on the button for the currently selected slide.
 * @param {HTMLButtonElement[]} dots - Pager buttons.
 * @param {number} current - Current zero-based slide index.
 */
function syncDots(dots, current) {
  for (const [index, button] of dots.entries()) {
    if (index === current) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  }
}

/**
 * Keeps offscreen slides out of keyboard navigation and accessibility APIs.
 * @param {object} swiper - Swiper with slide visibility tracking enabled.
 */
function syncSlides(swiper) {
  for (const slide of swiper.slides) {
    slide.toggleAttribute(
      'inert',
      !slide.classList.contains('swiper-slide-visible'),
    );
  }
}

/**
 * Makes a scrollable viewport reachable by keyboard when it has no controls.
 * @param {HTMLElement} viewport - Scroll container.
 * @param {boolean} focusable - Whether the viewport needs a tab stop.
 * @param {string} label - Localized scroll instructions.
 */
function setViewportTarget(viewport, focusable, label) {
  if (focusable) {
    viewport.tabIndex = 0;
    viewport.setAttribute('role', 'group');
    viewport.setAttribute('aria-label', label);
  } else {
    viewport.removeAttribute('tabindex');
    viewport.removeAttribute('role');
    viewport.removeAttribute('aria-label');
  }
}

/**
 * Enhances a slider while retaining its native scroll fallback on unload.
 * @param {HTMLElement} root - Slider component root.
 */
function enhance(root) {
  const slider = root.querySelector('.js-slider__slider');
  const viewport = slider?.querySelector('.js-slider__viewport');
  const track = viewport?.querySelector('.js-slider__track');
  if (!track) return;

  const slides = [...track.querySelectorAll(':scope > .js-slider__slide')];
  const keyboardLabel = slider.dataset.sliderKeyboardLabel;
  if (slides.length < 2) {
    slider.setAttribute('data-slider-static', '');
    // The server leaves a tab stop on composed tracks whose count is unknown.
    if (viewport.hasAttribute('tabindex')) {
      setViewportTarget(viewport, false, keyboardLabel);
      teardown.set(
        root,
        /** Restores the composed track's initial scroll fallback. */
        () => {
          setViewportTarget(viewport, true, keyboardLabel);
        },
      );
    }
    return;
  }

  const previous = slider.querySelector('.js-slider__previous');
  const next = slider.querySelector('.js-slider__next');
  const toggle = slider.querySelector('.js-slider__toggle');
  const pager = slider.querySelector('.js-slider__pager');
  const status = slider.querySelector('.js-slider__status');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const listener = new AbortController();
  const { signal } = listener;
  const dots =
    pager && slider.dataset.sliderPager === 'active-state'
      ? createDots(pager, slides.length, track.id)
      : [];
  const fraction = pager && slider.dataset.sliderPager === 'current-total';

  let selectedDot = null;
  let lastFocused = null;
  let hovered =
    getComputedStyle(slider).getPropertyValue('--slider-hovered').trim() ===
    'true';
  let autoplayWanted = slider.dataset.sliderAutoplay === 'true';
  let announcementTimer;

  slider.setAttribute('data-slider-initializing', '');
  const swiper = new Swiper(viewport, {
    modules: [Navigation, A11y, Autoplay, Pagination],
    init: false,
    slidesPerView: 'auto',
    spaceBetween: readGap(slider),
    speed: motion.matches ? 0 : 400,
    loop: slider.dataset.sliderLoop === 'true',
    watchOverflow: true,
    watchSlidesProgress: true,
    navigation:
      previous && next
        ? { prevEl: previous, nextEl: next, addIcons: false }
        : false,
    pagination: fraction
      ? {
          el: pager,
          type: 'fraction',
          currentClass: 'js-slider__fraction-current',
          totalClass: 'js-slider__fraction-total',
          lockClass: 'slider__pager--locked',
          modifierClass: 'slider__pager--',
          /**
           * Renders the visible numeric fraction. The separate status announces slides.
           * @param {string} currentClass - Class for Swiper's current count.
           * @param {string} totalClass - Class for Swiper's total count.
           * @returns {string} Markup for the fraction.
           */
          renderFraction(currentClass, totalClass) {
            return `<span class="${currentClass}"></span>/<span class="${totalClass}"></span>`;
          },
        }
      : false,
    autoplay: {
      // This behavior starts autoplay so only one listener handles the holds.
      enabled: false,
      delay: Number(slider.dataset.sliderAutoplayDelay),
      disableOnInteraction: false,
      pauseOnMouseEnter: false,
      waitForTransition: false,
    },
    a11y: {
      enabled: true,
      containerMessage: null,
      containerRoleDescriptionMessage: null,
      containerRole: null,
      itemRoleDescriptionMessage: null,
      slideRole: null,
      slideLabelMessage: null,
      id: track.id,
      wrapperLiveRegion: false,
      scrollOnFocus: false,
      prevSlideMessage: previous?.textContent.trim(),
      nextSlideMessage: next?.textContent.trim(),
    },
  });

  /**
   * Starts rotation when every hold clears and quiets slide announcements.
   */
  function syncAutoplay() {
    if (!toggle || signal.aborted) return;
    const runnable = !motion.matches && !swiper.isLocked;
    const playing =
      runnable &&
      autoplayWanted &&
      !hovered &&
      !document.hidden &&
      !slider.contains(document.activeElement);
    toggle.hidden = !runnable;
    toggle.dataset.sliderPlaying = String(autoplayWanted);
    if (playing && !swiper.autoplay.running) swiper.autoplay.start();
    else if (!playing && swiper.autoplay.running) swiper.autoplay.stop();
    status.setAttribute('aria-live', playing ? 'off' : 'polite');
  }

  /**
   * Updates the progress indicator and gives control-free sliders a tab stop.
   */
  function syncControls() {
    syncArrows(swiper, previous, next, lastFocused);
    if (pager) pager.hidden = swiper.isLocked;
    const target = !swiper.isLocked && !previous && dots.length === 0;
    viewport.toggleAttribute('data-slider-keyboard-target', target);
    setViewportTarget(viewport, target, keyboardLabel);
    syncDots(dots, selectedDot ?? swiper.realIndex);
    syncSlides(swiper);
    syncAutoplay();
  }

  /**
   * Announces a settled slide without reporting automatic rotation.
   */
  function announce() {
    clearTimeout(announcementTimer);
    if (swiper.autoplay.running) return;
    const slide = (selectedDot ?? swiper.realIndex) + 1;
    const message = slider.dataset.sliderStatusLabel
      .replaceAll('@current', String(slide))
      .replaceAll('@total', String(slides.length));
    if (status.textContent !== message) status.textContent = message;
  }

  /**
   * Updates controls immediately and waits for the destination slide to settle.
   */
  function syncPosition() {
    syncControls();
    clearTimeout(announcementTimer);
    announcementTimer = setTimeout(announce, swiper.params.speed);
  }

  /**
   * Clears explicit dot selection when the next move starts.
   */
  function resetDot() {
    selectedDot = null;
  }

  /**
   * Handles a pager jump or a change to the persistent autoplay preference.
   * @param {MouseEvent} event - Click within the slider.
   */
  function onClick(event) {
    if (track.contains(event.target)) return;
    if (event.target.closest('.js-slider__toggle') === toggle && toggle) {
      autoplayWanted = !autoplayWanted;
      syncAutoplay();
      return;
    }
    const dot = event.target.closest('.js-slider__dot');
    if (!dot || swiper.isLocked) return;
    const index = Number(dot.dataset.sliderSlide);
    if (swiper.params.loop) {
      swiper.slideToLoop(index);
    } else {
      swiper.slideTo(index);
      // Trailing slides can share a snap position. Keep the requested dot.
      selectedDot = index;
      syncPosition();
    }
  }

  /**
   * Moves only this carousel when an arrow key is pressed inside it.
   * @param {KeyboardEvent} event - Key press originating in the slider.
   */
  function onKeyDown(event) {
    const left = event.key === 'ArrowLeft';
    if (
      swiper.isLocked ||
      track.contains(event.target) ||
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      (!left && event.key !== 'ArrowRight')
    )
      return;

    event.preventDefault();
    if (left === swiper.rtlTranslate) swiper.slideNext();
    else swiper.slidePrev();
  }

  /**
   * Holds rotation while the pointer is in the slider.
   * @param {MouseEvent} event - Mouse entry or exit.
   */
  function onHover(event) {
    hovered = event.type === 'mouseenter';
    syncAutoplay();
  }

  /**
   * Remembers focused controls for handoff and holds rotation on entry.
   * @param {FocusEvent} event - Focus moved to an element in the slider.
   */
  function onFocus(event) {
    lastFocused = event.target;
    syncAutoplay();
  }

  /**
   * Rechecks focus after the destination receives it.
   */
  function afterFocus() {
    if (signal.aborted) return;
    if (!slider.contains(document.activeElement)) lastFocused = null;
    syncAutoplay();
  }

  /**
   * Waits for focus to settle, including when Swiper disables a control.
   */
  function onBlur() {
    queueMicrotask(afterFocus);
  }

  /**
   * Applies a changed motion preference without rebuilding the slider.
   */
  function onMotionChange() {
    swiper.params.speed = motion.matches ? 0 : 400;
    syncAutoplay();
  }

  slider.addEventListener('keydown', onKeyDown, { signal });
  slider.addEventListener('click', onClick, { signal });
  slider.addEventListener('mouseenter', onHover, { signal });
  slider.addEventListener('mouseleave', onHover, { signal });
  slider.addEventListener('focusin', onFocus, { signal });
  slider.addEventListener('focusout', onBlur, { signal });
  document.addEventListener('visibilitychange', syncAutoplay, { signal });
  motion.addEventListener('change', onMotionChange, { signal });
  swiper.on('beforeSlideChangeStart', resetDot);
  swiper.on('slideChange', syncPosition);
  swiper.on('transitionEnd', announce);
  swiper.on('update resize lock unlock', syncControls);
  swiper.on('progress', syncSlides);
  swiper.init();

  slider.setAttribute('data-slider-ready', '');
  slider.removeAttribute('data-slider-initializing');
  syncControls();
  announce();

  /**
   * Restores the scroll fallback and removes all enhancement state.
   */
  function restore() {
    listener.abort();
    clearTimeout(announcementTimer);
    swiper.destroy(true, true);
    for (const slide of slides) slide.removeAttribute('inert');
    for (const control of [previous, next, toggle, pager]) {
      if (control) control.hidden = true;
    }
    for (const button of [previous, next]) {
      if (!button) continue;
      button.disabled = false;
      button.removeAttribute('aria-disabled');
      button.removeAttribute('tabindex');
    }
    if (toggle) toggle.dataset.sliderPlaying = 'true';
    if (pager) pager.replaceChildren();
    status.textContent = '';
    status.setAttribute('aria-live', 'polite');
    viewport.removeAttribute('data-slider-keyboard-target');
    setViewportTarget(viewport, true, keyboardLabel);
    slider.removeAttribute('data-slider-ready');
  }

  teardown.set(root, restore);
}

/**
 * Releases one Slider's enhancement resources after an unload.
 * @param {HTMLElement} root - Slider root returned by once.remove().
 */
function unload(root) {
  teardown.get(root)?.();
  teardown.delete(root);
  root
    .querySelector('.js-slider__slider')
    ?.removeAttribute('data-slider-static');
}

Drupal.behaviors.emulsifySlider = {
  /**
   * Enhances sliders once in the attached document or subtree.
   * @param {Document|DocumentFragment|Element} context - Attachment context.
   */
  attach(context) {
    once(onceKey, rootsIn(context)).forEach(enhance);
  },

  /**
   * Restores native scrolling when a slider's subtree is unloaded.
   * @param {Document|DocumentFragment|Element} context - Unloaded subtree.
   * @param {object} settings - Drupal settings supplied by the caller.
   * @param {string} trigger - Lifecycle trigger.
   */
  detach(context, settings, trigger) {
    if (trigger === 'unload')
      once.remove(onceKey, rootsIn(context)).forEach(unload);
  },
};
