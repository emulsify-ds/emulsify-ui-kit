/**
 * @file Adds controls, settling, and rotation to the native Slider scrollport.
 */

Drupal.behaviors.emulsifySlider =
  /**
   * Keeps the behavior and its lifecycle state out of the global scope.
   * @returns {object} The Drupal Slider behavior.
   */
  (function sliderBehavior() {
    const onceKey = 'emulsify-slider';
    const selector = '.js-slider';
    const teardown = new WeakMap();
    const tolerance = 1;

    /**
     * Finds Slider roots in an attachment context, including the context itself.
     * @param {Document|DocumentFragment|Element} context - Behavior context.
     * @returns {Element[]} Slider roots to process.
     */
    function rootsIn(context) {
      const roots = [...context.querySelectorAll(selector)];
      if (context.matches?.(selector)) roots.unshift(context);
      return roots;
    }

    /**
     * Saves the current values of attributes the behavior will change.
     * @param {Element|null} element - Element whose attributes will change.
     * @param {...string} names - Attribute names.
     * @returns {Function} Restores the original attribute values.
     */
    function preserve(element, ...names) {
      const originals = names.map(
        /**
         * Captures an attribute's original value and presence.
         * @param {string} name - Attribute name.
         * @returns {string|null|undefined} Original value.
         */
        (name) => element?.getAttribute(name),
      );
      return /** Restores the captured attributes. */ () => {
        if (!element) return;
        for (const [index, name] of names.entries()) {
          if (originals[index] === null) element.removeAttribute(name);
          else element.setAttribute(name, originals[index]);
        }
      };
    }

    /**
     * Builds the pager buttons for slides supplied through a rendered slot.
     * @param {HTMLElement} pager - The authored pager wrapper.
     * @param {number} count - Number of slides.
     * @param {string} viewportId - ID of the scrollport that the pager controls.
     * @returns {HTMLButtonElement[]} Named marker buttons in slide order.
     */
    function createDots(pager, count, viewportId) {
      const dots = [];
      for (let index = 0; index < count; index += 1) {
        const dot = pager.ownerDocument.createElement('button');
        dot.type = 'button';
        dot.className = pager.dataset.sliderDotClass;
        dot.dataset.sliderIndex = String(index);
        dot.setAttribute('aria-controls', viewportId);
        dot.setAttribute(
          'aria-label',
          pager.dataset.sliderPagerLabel.replaceAll(
            '@slide',
            String(index + 1),
          ),
        );
        dots.push(dot);
      }
      pager.append(...dots);
      return dots;
    }

    /**
     * Adds controls to one Slider, preserving the native scroll interaction.
     * @param {HTMLElement} root - Slider root.
     */
    function enhance(root) {
      const slider = root.querySelector('.js-slider__slider');
      const viewport = slider?.querySelector('.js-slider__viewport');
      const track = viewport?.querySelector('.js-slider__track');
      const slides = [...(track?.children ?? [])].filter(
        /**
         * Excludes auxiliary elements from the slide sequence.
         * @param {Element} child - A direct child of the track.
         * @returns {boolean} Whether it is a slide.
         */
        (child) => child.matches('.js-slider__slide'),
      );
      const total = slides.length;
      if (!total || !viewport || !slider) return;

      const doc = root.ownerDocument;
      const win = doc.defaultView;
      const motion = win.matchMedia('(prefers-reduced-motion: reduce)');
      const hasScrollend = typeof viewport.onscrollend !== 'undefined';
      const controller = new win.AbortController();
      const options = { signal: controller.signal };
      const previous = slider.querySelector('.js-slider__previous');
      const next = slider.querySelector('.js-slider__next');
      const toggle = slider.querySelector('.js-slider__toggle');
      const pager = slider.querySelector('.js-slider__pager');
      const fraction = pager?.querySelector('.js-slider__fraction-current');
      const fractionTotal = pager?.querySelector('.js-slider__fraction-total');
      const status = slider.querySelector('.js-slider__status');
      const authoredDots = [
        ...(pager?.querySelectorAll('.js-slider__dot') ?? []),
      ];
      const generatedDots =
        !authoredDots.length &&
        slider.dataset.sliderPager === 'active-state' &&
        pager
          ? createDots(pager, total, viewport.id)
          : [];
      const dots = authoredDots.length ? authoredDots : generatedDots;
      const restorers = [
        preserve(slider, 'data-slider-ready', 'data-slider-static'),
        preserve(
          viewport,
          'tabindex',
          'data-slider-keyboard-target',
          'data-slider-parking',
        ),
        preserve(track, 'style', 'data-slider-loop-ready'),
        preserve(previous, 'disabled'),
        preserve(next, 'disabled'),
        preserve(toggle, 'disabled', 'data-slider-playing'),
        preserve(status, 'aria-live'),
      ];
      for (const dot of authoredDots)
        restorers.push(preserve(dot, 'aria-current'));

      const initialPosition = viewport.scrollLeft;
      const initialFraction = fraction?.textContent;
      const initialTotal = fractionTotal?.textContent;
      const initialStatus = status?.textContent;
      const direction =
        win.getComputedStyle(viewport).direction === 'rtl' ? -1 : 1;
      const hasControls = Boolean(previous || next || dots.length);
      const wantsLoop = slider.dataset.sliderLoop === 'true' && total >= 3;
      if (wantsLoop && !win.CSS?.supports?.('order: sibling-count()')) {
        track.style.setProperty('--children-count', String(total));
      }

      let current = 0;
      let marker = -1;
      let pageSize = 1;
      let viewportWidth;
      let looping = false;
      let pending;
      let queued;
      let feedbackFrame;
      let parkingFrame;
      let settleTimer;
      let autoplayTimer;
      let autoplayWanted = slider.dataset.sliderAutoplay === 'true';
      let hovered = false;

      /**
       * Measures the slide start in the browser's scroll coordinate system.
       * @param {number} index - Zero-based slide index.
       * @returns {number} Signed physical scroll offset, before clamping.
       */
      function slideStart(index) {
        const slide = slides[index].getBoundingClientRect();
        const box = viewport.getBoundingClientRect();
        const delta =
          direction === 1 ? slide.left - box.left : slide.right - box.right;
        return viewport.scrollLeft + delta;
      }

      /**
       * Returns the largest scroll distance in the inline-forward direction.
       * @returns {number} Nonnegative scroll distance.
       */
      function scrollRange() {
        return Math.max(0, viewport.scrollWidth - viewport.clientWidth);
      }

      /**
       * Clamps a physical scroll offset to the scrollport's reachable range.
       * @param {number} left - Signed physical scroll offset.
       * @returns {number} Reachable physical scroll offset.
       */
      function clampPosition(left) {
        return (
          direction * Math.max(0, Math.min(scrollRange(), left * direction))
        );
      }

      /**
       * Finds the slide nearest the viewport's inline start at an offset.
       * @param {number} [left=viewport.scrollLeft] - Signed physical offset.
       * @returns {number} Original index of the leading slide.
       */
      function leadingSlide(left = viewport.scrollLeft) {
        let nearest = current;
        let distance = Infinity;
        for (let index = 0; index < total; index += 1) {
          const candidate = Math.abs(slideStart(index) - left);
          if (candidate < distance) {
            nearest = index;
            distance = candidate;
          }
        }
        return nearest;
      }

      /**
       * Keeps an explicitly chosen trailing marker selected at a shared snap.
       * @returns {number} Original index of the current marker or leading slide.
       */
      function visibleSlide() {
        return Math.abs(
          clampPosition(slideStart(current)) - viewport.scrollLeft,
        ) <= tolerance
          ? current
          : leadingSlide();
      }

      /**
       * Toggles the active pager marker without touching a focused marker.
       * @param {number} index - Original index of the active slide.
       */
      function markSlide(index) {
        if (marker === index) return;
        dots[marker]?.removeAttribute('aria-current');
        dots[index]?.setAttribute('aria-current', 'true');
        marker = index;
      }

      /** Removes the temporary scrollport lock after Safari paints the reorder. */
      function unlockParking() {
        viewport.removeAttribute('data-slider-parking');
        win.cancelAnimationFrame(parkingFrame);
        parkingFrame = undefined;
      }

      /** Schedules removal of the lock for the next frame. */
      function finishParking() {
        parkingFrame = win.requestAnimationFrame(unlockParking);
      }

      /**
       * Changes the parked slide while keeping the anchor at the same location.
       * @param {number} anchor - Slide currently leading the visible area.
       * @param {number|null} orderIndex - Settled index, or null for DOM order.
       * @param {boolean} lock - Whether to hold overflow until the reorder paints.
       */
      function park(anchor, orderIndex, lock) {
        const value = orderIndex === null ? '' : String(orderIndex);
        if (
          value === track.style.getPropertyValue('--current') &&
          looping === track.hasAttribute('data-slider-loop-ready')
        )
          return;

        win.cancelAnimationFrame(parkingFrame);
        const before = slideStart(anchor) - viewport.scrollLeft;
        viewport.dataset.sliderParking = lock ? 'locked' : 'unlocked';
        track.toggleAttribute('data-slider-loop-ready', looping);
        if (value) track.style.setProperty('--current', value);
        else track.style.removeProperty('--current');
        const delta = slideStart(anchor) - viewport.scrollLeft - before;
        if (Math.abs(delta) > tolerance) {
          viewport.scrollTo({
            left: clampPosition(viewport.scrollLeft + delta),
            behavior: 'instant',
          });
          if (lock) {
            parkingFrame = win.requestAnimationFrame(finishParking);
            return;
          }
        }
        unlockParking();
      }

      /**
       * Checks the end reached by finite scrolling.
       * @returns {boolean} Whether further inline-forward movement is unavailable.
       */
      function atEnd() {
        return scrollRange() - viewport.scrollLeft * direction <= tolerance;
      }

      /** Disables finite boundary arrows and hands off focus before disabling. */
      function syncArrows() {
        if (!previous || !next) return;
        const locked = scrollRange() <= tolerance;
        const disablePrevious =
          locked || (!looping && viewport.scrollLeft * direction <= tolerance);
        const disableNext = locked || (!looping && atEnd());
        if (!disablePrevious) previous.disabled = false;
        if (!disableNext) next.disabled = false;
        const focused = doc.activeElement;
        if (focused === previous && disablePrevious) {
          (disableNext ? viewport : next).focus({ preventScroll: true });
        } else if (focused === next && disableNext) {
          (disablePrevious ? viewport : previous).focus({
            preventScroll: true,
          });
        }
        previous.disabled = disablePrevious;
        next.disabled = disableNext;
      }

      /** Schedules rotation only while the reader and operating system allow it. */
      function syncAutoplay() {
        win.clearTimeout(autoplayTimer);
        if (!toggle) return;
        const canRotate = !motion.matches && scrollRange() > tolerance;
        toggle.disabled = !canRotate;
        toggle.dataset.sliderPlaying = String(canRotate && autoplayWanted);
        const playing =
          canRotate &&
          autoplayWanted &&
          !hovered &&
          !doc.hidden &&
          !slider.contains(doc.activeElement);
        if (status)
          status.setAttribute('aria-live', playing ? 'off' : 'polite');
        if (playing && !pending) {
          autoplayTimer = win.setTimeout(
            advance,
            Number(slider.dataset.sliderAutoplayDelay) || 5000,
          );
        }
      }

      /**
       * Synchronizes settled state and announces an actual manual slide change.
       * @param {number} index - Index that reached its snap position.
       * @param {boolean} automatic - Whether rotation initiated this movement.
       */
      function syncPosition(index, automatic) {
        const changed = current !== index;
        current = index;
        markSlide(index);
        if (fraction) fraction.textContent = String(index + 1);
        if (fractionTotal) fractionTotal.textContent = String(total);
        syncArrows();
        if (!looping && scrollRange() > tolerance && atEnd())
          autoplayWanted = false;
        if (changed && !automatic && status) {
          status.textContent = slider.dataset.sliderStatusLabel
            .replaceAll('@current', String(index + 1))
            .replaceAll('@total', String(total));
        }
        syncAutoplay();
      }

      /** Settles one movement, ignoring early events from a previous move. */
      function settle() {
        if (viewport.hasAttribute('data-slider-parking')) return;
        if (
          pending &&
          Math.abs(viewport.scrollLeft - pending.target) > tolerance
        )
          return;
        const index = pending?.index ?? visibleSlide();
        const automatic = pending?.automatic ?? false;
        const follow = queued;
        pending = undefined;
        queued = undefined;
        if (looping) park(index, index, !follow);
        syncPosition(index, automatic);
        if (follow) requestSlide(follow.index, follow.automatic);
      }

      /**
       * Requests a movement while retaining the index for rapid follow-up input.
       * @param {number} index - Original index of the destination slide.
       * @param {boolean} automatic - Whether the rotation timer made the request.
       */
      function requestSlide(index, automatic) {
        if (viewport.hasAttribute('data-slider-parking')) unlockParking();
        const target = clampPosition(slideStart(index));
        if (
          pending?.index === index &&
          Math.abs(pending.target - target) <= tolerance
        )
          return;
        pending = { index, target, automatic };
        markSlide(index);
        syncAutoplay();
        if (Math.abs(viewport.scrollLeft - target) <= tolerance) {
          // A previous smooth scroll may still be waiting for its first frame.
          viewport.scrollTo({ left: target, behavior: 'instant' });
          settle();
          return;
        }
        viewport.scrollTo({
          left: target,
          behavior: motion.matches ? 'instant' : 'auto',
        });
      }

      /**
       * Moves one view, stopping at the edge before a subsequent wrap.
       * @param {number} step - Positive for next, negative for previous.
       * @param {boolean} automatic - Whether the rotation timer initiated it.
       */
      function move(step, automatic = false) {
        if (scrollRange() <= tolerance) return;
        const from = queued?.index ?? pending?.index ?? leadingSlide();
        const last = total - 1;
        let index = Math.max(0, Math.min(last, from + step * pageSize));
        if (looping && step < 0 && from === 0) index = last;
        if (looping && step > 0 && from === last) index = 0;
        if (!looping) index = leadingSlide(clampPosition(slideStart(index)));

        // A rapid wrap may need the previous move to park the destination first.
        const wrongDirection =
          (slideStart(index) - slideStart(from)) * direction * step <
          -tolerance;
        if (pending && looping && (wrongDirection || queued)) {
          queued = { index, automatic };
          markSlide(index);
          return;
        }
        requestSlide(index, automatic);
      }

      /** Advances rotation, restarting only after an explicit Play at the end. */
      function advance() {
        if (!looping && atEnd()) requestSlide(0, true);
        else move(1, true);
      }

      /** Reflects native swipe, keyboard, and focus scrolling on the markers. */
      function syncScrollFeedback() {
        feedbackFrame = undefined;
        if (!pending && !viewport.hasAttribute('data-slider-parking')) {
          markSlide(visibleSlide());
        }
      }

      /** Schedules live markers and settles on older engines without scrollend. */
      function onScroll() {
        if (!pending && dots.length && !feedbackFrame) {
          feedbackFrame = win.requestAnimationFrame(syncScrollFeedback);
        }
        if (!hasScrollend) {
          win.clearTimeout(settleTimer);
          settleTimer = win.setTimeout(settle, 120);
        }
      }

      /** Allows direct browser scrolling to supersede a requested movement. */
      function beginNativeScroll() {
        pending = undefined;
        queued = undefined;
      }

      /**
       * Wires arrows, markers, and the rotation preference.
       * @param {MouseEvent} event - Click in this slider.
       */
      function onClick(event) {
        if (track.contains(event.target)) return;
        const button = event.target.closest?.(
          '.js-slider__previous, .js-slider__next, .js-slider__toggle, .js-slider__dot',
        );
        if (button === previous && previous) move(-1);
        else if (button === next && next) move(1);
        else if (button === toggle && toggle) {
          autoplayWanted = !autoplayWanted;
          syncAutoplay();
        } else if (button && dots.includes(button)) {
          const index = Number(button.dataset.sliderIndex);
          queued = undefined;
          if (looping && index !== current) park(leadingSlide(), null, false);
          requestSlide(index, false);
        }
      }

      /**
       * Holds rotation while a pointer is inside the slider.
       * @param {MouseEvent} event - Entry or exit of the slider.
       */
      function onHover(event) {
        hovered = event.type === 'mouseenter';
        syncAutoplay();
      }

      /** Rechecks rotation after the next focus target has received focus. */
      function afterFocus() {
        if (!controller.signal.aborted) syncAutoplay();
      }

      /** Defers the focus-out check until the browser finishes moving focus. */
      function onBlur() {
        queueMicrotask(afterFocus);
      }

      /** Recomputes the page size and parking when the available size changes. */
      function measure() {
        if (viewportWidth === viewport.clientWidth) return;
        viewportWidth = viewport.clientWidth;
        const gap =
          Number.parseFloat(win.getComputedStyle(track).columnGap) || 0;
        const slideWidth = slides[0].getBoundingClientRect().width;
        pageSize = slideWidth
          ? Math.max(1, Math.round((viewportWidth + gap) / (slideWidth + gap)))
          : 1;
        looping = wantsLoop && total > pageSize;
        park(current, looping ? current : null, true);
        const scrollable = scrollRange() > tolerance;
        if (total > 1) viewport.tabIndex = scrollable ? 0 : -1;
        viewport.toggleAttribute(
          'data-slider-keyboard-target',
          scrollable && !hasControls,
        );
        syncPosition(current, false);
      }

      slider.toggleAttribute('data-slider-static', total < 2);
      slider.setAttribute('data-slider-ready', '');

      slider.addEventListener('click', onClick, options);
      slider.addEventListener('mouseenter', onHover, options);
      slider.addEventListener('mouseleave', onHover, options);
      slider.addEventListener('focusin', syncAutoplay, options);
      slider.addEventListener('focusout', onBlur, options);
      doc.addEventListener('visibilitychange', syncAutoplay, options);
      motion.addEventListener('change', syncAutoplay, options);
      viewport.addEventListener('scroll', onScroll, {
        ...options,
        passive: true,
      });
      if (hasScrollend) viewport.addEventListener('scrollend', settle, options);
      for (const event of ['wheel', 'pointerdown', 'keydown', 'focusin']) {
        viewport.addEventListener(event, beginNativeScroll, options);
      }

      current = leadingSlide();
      measure();
      const resize = new win.ResizeObserver(measure);
      resize.observe(viewport);

      /** Restores server markup, scroll position, and listener ownership. */
      function restore() {
        controller.abort();
        resize.disconnect();
        win.cancelAnimationFrame(parkingFrame);
        win.cancelAnimationFrame(feedbackFrame);
        win.clearTimeout(settleTimer);
        win.clearTimeout(autoplayTimer);
        for (const restoreAttributes of restorers) restoreAttributes();
        for (const dot of generatedDots) dot.remove();
        if (fraction) fraction.textContent = initialFraction;
        if (fractionTotal) fractionTotal.textContent = initialTotal;
        if (status) status.textContent = initialStatus;
        viewport.scrollTo({ left: initialPosition, behavior: 'instant' });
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
    }

    return {
      /**
       * Enhances sliders once in the attached document or subtree.
       * @param {Document|DocumentFragment|Element} context - Attachment context.
       */
      attach(context) {
        once(onceKey, rootsIn(context)).forEach(enhance);
      },

      /**
       * Restores the unenhanced state when a Slider is unloaded.
       * @param {Document|DocumentFragment|Element} context - Unloaded subtree.
       * @param {object} settings - Drupal settings supplied by the caller.
       * @param {string} trigger - Lifecycle trigger.
       */
      detach(context, settings, trigger) {
        if (trigger === 'unload')
          once.remove(onceKey, rootsIn(context)).forEach(unload);
      },
    };
  })();
