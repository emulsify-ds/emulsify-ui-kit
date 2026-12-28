/**
 * @file Drupal.behaviors.emulsifyActionMenu attaches once per .js-action-menu
 * with the emulsify-action-menu key. Native popovers own disclosure, ARIA,
 * Escape and outside dismissal. Tab leaves .js-action-menu__card normally.
 * Only actions in .js-action-menu__list dismiss on activation.
 * A choice returns focus to .js-action-menu__toggle before its handler runs.
 * Without CSS anchors, data-action-menu-alignment and
 * data-action-menu-placement select the button edge.
 * Unload releases the listeners, measurements and once marker.
 */

Drupal.behaviors.emulsifyActionMenu = (
  /**
   * Shares unload handlers across Drupal lifecycle calls.
   *
   * @returns {object} Attachment and unload hooks.
   */
  () => {
    const selector = '.js-action-menu';
    const behaviorId = 'emulsify-action-menu';
    const cleanups = new WeakMap();

    /**
     * Finds component roots within a lifecycle update.
     *
     * @param {Document|DocumentFragment|Element} context - Root of the Drupal update.
     * @returns {Element[]} Matching roots in the context.
     */
    function rootsIn(context) {
      const descendants = [...context.querySelectorAll(selector)];
      // An Ajax fragment can be a component root itself.
      return context.matches?.(selector)
        ? [context, ...descendants]
        : descendants;
    }

    /**
     * Reads the browser's own disclosure state, including scripted opens.
     *
     * @param {HTMLElement} card - Popover controlled by the action button.
     * @returns {boolean} Whether the card is open.
     */
    function isOpen(card) {
      return card.matches('.js-action-menu__card:popover-open');
    }

    /**
     * Aligns the card to its button, leaving placement to CSS where supported.
     *
     * @param {HTMLElement} root - Wrapper with the preferred placement and alignment.
     * @param {HTMLButtonElement} toggle - Popover invoker.
     * @param {HTMLElement} card - Popover in the top layer.
     * @param {HTMLElement} list - Scrolling choices below the optional header.
     * @param {AbortSignal} signal - Lifetime of the Drupal attachment.
     */
    function followButton(root, toggle, card, list, signal) {
      const view = root.ownerDocument.defaultView;
      const anchors = view.CSS?.supports(
        '(position-area: block-end span-inline-end) and (position-try-fallbacks: flip-block) and (min-inline-size: anchor-size(width))',
      );
      const dock = view.matchMedia('(width < 30rem)');
      let frame;
      let observer;

      /** Grow from the actual edge CSS picked, including a flipped fallback. */
      function followAnchor() {
        const style = view.getComputedStyle(card);
        if (!style.positionArea || style.positionArea === 'none') return;
        // Logical position-area serializes the block axis first. The
        // spanning axis runs along the trigger-facing edge of the card.
        const [block, inline] = style.positionArea.split(' ');
        const towardLeft = (inline === 'start') !== (style.direction === 'rtl');
        let origin = block === 'start' ? 'bottom' : 'top';
        if (block.startsWith('span-')) origin = towardLeft ? 'right' : 'left';
        const property = '--local-action-menu-origin';
        card.style.setProperty(property, origin);
        // Firefox can cache the original computed style after a flip.
        // Invalidate only a stale try, before painting the new origin.
        if (style.getPropertyValue(property).trim() !== origin) {
          const tries = card.style.positionTryFallbacks;
          card.style.positionTryFallbacks = 'none';
          card.getBoundingClientRect();
          card.style.positionTryFallbacks = tries;
        }
      }

      /** Positions an unanchored card and caps the list at the viewport edge. */
      function place() {
        if (dock.matches) return;
        const gap = 4;
        const sideGap = 8;
        const { clientWidth, clientHeight } =
          root.ownerDocument.documentElement;
        const button = toggle.getBoundingClientRect();
        const style = view.getComputedStyle(card);
        const rtl = view.getComputedStyle(toggle).direction === 'rtl';
        const right = (root.dataset.actionMenuAlignment === 'right') !== rtl;
        const before = button.left - sideGap - gap;
        const after = clientWidth - button.right - sideGap - gap;
        const minWidth = parseFloat(style.minInlineSize);
        const beside =
          root.dataset.actionMenuPlacement === 'beside' &&
          Math.max(before, after) >= minWidth;
        const onLeft = right ? before >= minWidth : after < minWidth;

        // Constrain the width before measuring any wrapped actions.
        const sideRoom = onLeft ? before : after;
        const limit = beside
          ? sideRoom
          : Math.max(button.right, clientWidth - button.left) - gap;
        card.style.setProperty('--local-action-menu-width', limit + 'px');
        const width = card.offsetWidth;
        const height =
          card.offsetHeight + list.scrollHeight - list.clientHeight;
        let left;
        let origin;
        let start = button.bottom + gap;
        let end = button.top - gap;
        if (beside) {
          left = onLeft
            ? button.left - sideGap - width
            : button.right + sideGap;
          origin = onLeft ? 'right' : 'left';
          const axis =
            parseFloat(style.getPropertyValue('--local-action-menu-axis')) ||
            27;
          start = (button.top + button.bottom) / 2 - axis;
          end = button.bottom - gap;
        } else {
          const maxLeft = clientWidth - gap - width;
          left = right ? button.right - width : button.left;
          if (left < gap || left > maxLeft)
            left = right ? button.left : button.right - width;
        }
        start = Math.max(gap, start);
        end = Math.min(clientHeight - gap, end);
        const below = clientHeight - gap - start;
        const above = end - gap;
        const flip = height > below && above > below;
        const room = flip ? above : below;
        const top = flip ? end - Math.min(height, room) : start;

        card.setAttribute('data-action-menu-positioned', '');
        card.toggleAttribute('data-action-menu-above', flip);
        card.style.setProperty(
          '--local-action-menu-origin',
          origin ?? (flip ? 'bottom' : 'top'),
        );
        card.style.setProperty('--local-action-menu-height', room + 'px');
        card.style.setProperty(
          '--local-action-menu-left',
          Math.max(gap, Math.min(left, clientWidth - gap - width)) + 'px',
        );
        card.style.setProperty('--local-action-menu-top', top + 'px');
      }

      /** Follow scroll and resize only where anchors cannot. */
      function watch() {
        if (!isOpen(card)) return;
        if (anchors) {
          followAnchor();
          return;
        }
        place();
        observer = new view.ResizeObserver(place);
        observer.observe(toggle);
        observer.observe(card);
        view.addEventListener('scroll', place, true);
        view.addEventListener('resize', place);
      }

      /** Leave the last coordinates in place during the exit. */
      function stop() {
        view.cancelAnimationFrame(frame);
        observer?.disconnect();
        view.removeEventListener('scroll', place, true);
        view.removeEventListener('resize', place);
      }

      card.addEventListener(
        'beforetoggle',
        /**
         * Waits until the card has dimensions, before its first paint.
         *
         * @param {ToggleEvent} event - Incoming native popover state.
         */
        (event) => {
          if (event.newState === 'open')
            frame = view.requestAnimationFrame(watch);
          else {
            if (anchors) followAnchor();
            stop();
          }
        },
        { signal },
      );
      signal.addEventListener(
        'abort',
        /** Releases geometry owned by this placement fallback. */
        () => {
          stop();
          card.removeAttribute('data-action-menu-positioned');
          card.removeAttribute('data-action-menu-above');
          for (const prop of ['width', 'height', 'left', 'top', 'origin'])
            card.style.removeProperty(`--local-action-menu-${prop}`);
        },
      );
      watch();
    }

    /**
     * Adds focus handling only where the card is a native popover.
     *
     * @param {HTMLElement} root - One action menu.
     */
    function enhance(root) {
      const toggle = root.querySelector('.js-action-menu__toggle');
      const card = root.querySelector('.js-action-menu__card');
      const list = card?.querySelector(':scope > .js-action-menu__list');
      if (!toggle || !list || !card.hidePopover) return;
      const controller = new AbortController();
      const { signal } = controller;
      const doc = root.ownerDocument;
      const view = doc.defaultView;
      let frame;
      followButton(root, toggle, card, list, signal);

      root.addEventListener(
        'keydown',
        /**
         * Lets Tab and Shift+Tab move focus before checking the destination.
         *
         * @param {KeyboardEvent} event - Key pressed on the trigger or a choice.
         */
        (event) => {
          if (event.key !== 'Tab' || !isOpen(card)) return;
          view.cancelAnimationFrame(frame);
          frame = view.requestAnimationFrame(
            /** Dismisses the card without redirecting the browser's Tab stop. */
            () => {
              if (
                !event.defaultPrevented &&
                !card.contains(doc.activeElement) &&
                isOpen(card)
              )
                card.hidePopover();
            },
          );
        },
        { signal },
      );

      list.addEventListener(
        'click',
        /**
         * Captures choices before a CMS handler can open a dialog. Keep the
         * original target and default action, including a form submission.
         *
         * @param {MouseEvent} event - Activation anywhere inside a choice.
         */
        (event) => {
          if (!isOpen(card)) return;
          for (const node of event.composedPath()) {
            if (node === list) return;
            if (
              node.localName !== 'button' &&
              !(node.localName === 'a' && node.hasAttribute('href'))
            )
              continue;
            if (node.disabled || node.getAttribute('aria-disabled') === 'true')
              return;
            card.hidePopover();
            toggle.focus({ preventScroll: true });
            return;
          }
        },
        { capture: true, signal },
      );

      cleanups.set(
        root,
        /** Stops listening before closing any popover about to be removed. */
        () => {
          controller.abort();
          view.cancelAnimationFrame(frame);
          if (isOpen(card)) card.hidePopover();
        },
      );
    }

    return {
      /**
       * Marks new component roots once across Drupal attach calls.
       *
       * @param {Document|DocumentFragment|Element} context - Root of the attachment.
       */
      attach(context) {
        once(behaviorId, rootsIn(context)).forEach(enhance);
      },

      /**
       * Releases the once key when Drupal unloads component markup.
       *
       * @param {Document|DocumentFragment|Element} context - Root being detached.
       * @param {object} settings - Settings supplied by Drupal.
       * @param {string} trigger - Reason for the detach call.
       */
      detach(context, settings, trigger) {
        if (trigger !== 'unload') return;
        for (const root of once.remove(behaviorId, rootsIn(context))) {
          cleanups.get(root)?.();
          cleanups.delete(root);
        }
      },
    };
  }
)();
