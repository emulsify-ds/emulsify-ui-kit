/**
 * @file Drupal.behaviors.emulsifyActionMenu attaches once per .js-action-menu
 * with the emulsify-action-menu key. Native popovers own disclosure, ARIA,
 * Escape and outside dismissal. Tab leaves .js-action-menu__list normally.
 * A choice returns focus to .js-action-menu__toggle before its handler runs.
 * Without CSS anchors, data-action-menu-alignment selects the button edge.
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
     * @param {HTMLElement} list - Popover controlled by the action button.
     * @returns {boolean} Whether the list is open.
     */
    function isOpen(list) {
      return list.matches('.js-action-menu__list:popover-open');
    }

    /**
     * Aligns the popover to its button when CSS cannot place and flip it.
     *
     * @param {HTMLElement} root - Wrapper with the preferred logical alignment.
     * @param {HTMLButtonElement} toggle - Popover invoker.
     * @param {HTMLElement} list - List in the top layer.
     * @param {AbortSignal} signal - Lifetime of the Drupal attachment.
     */
    function followButton(root, toggle, list, signal) {
      const view = root.ownerDocument.defaultView;
      if (
        view.CSS?.supports(
          '(position-area: block-end span-inline-end) and (position-try-fallbacks: flip-block) and (min-inline-size: anchor-size(width))',
        )
      )
        return;

      let frame;
      let observer;

      /** Flips each axis independently and caps scrolling at the viewport edge. */
      function place() {
        const gap = 4;
        const viewport = root.ownerDocument.documentElement;
        const button = toggle.getBoundingClientRect();
        const rtl = view.getComputedStyle(toggle).direction === 'rtl';
        const right = (root.dataset.actionMenuAlignment === 'right') !== rtl;
        list.setAttribute('data-action-menu-positioned', '');
        list.style.setProperty(
          '--local-action-menu-width',
          `${button.width}px`,
        );

        // Layout dimensions ignore the entrance scale and include the border.
        const width = list.offsetWidth;
        const height =
          list.scrollHeight + list.offsetHeight - list.clientHeight;
        const maxLeft = viewport.clientWidth - gap - width;
        const end = button.right - width;
        let left = right ? end : button.left;
        if (left < gap || left > maxLeft) left = right ? button.left : end;
        left = Math.max(gap, Math.min(left, maxLeft));

        const above = button.top - 2 * gap;
        const below = viewport.clientHeight - button.bottom - 2 * gap;
        const flip = height > below && above > below;
        const room = Math.min(
          viewport.clientHeight - 2 * gap,
          flip ? above : below,
        );
        const top = flip
          ? Math.min(button.top - gap, viewport.clientHeight - gap) -
            Math.min(height, room)
          : Math.max(gap, button.bottom + gap);
        list.toggleAttribute('data-action-menu-above', flip);
        list.style.setProperty('--local-action-menu-height', `${room}px`);
        list.style.setProperty('--local-action-menu-left', `${left}px`);
        list.style.setProperty('--local-action-menu-top', `${top}px`);
      }

      /** Follows scrolling ancestors, including Table's overflow region. */
      function watch() {
        if (!isOpen(list)) return;
        place();
        observer = new view.ResizeObserver(place);
        observer.observe(toggle);
        observer.observe(list);
        view.addEventListener('scroll', place, true);
        view.addEventListener('resize', place);
      }

      /** Leaves the last coordinates in place during the exit. */
      function stop() {
        view.cancelAnimationFrame(frame);
        observer?.disconnect();
        view.removeEventListener('scroll', place, true);
        view.removeEventListener('resize', place);
      }

      list.addEventListener(
        'beforetoggle',
        /**
         * Waits until the list has dimensions, before its first paint.
         *
         * @param {ToggleEvent} event - Incoming native popover state.
         */
        (event) => {
          if (event.newState === 'open')
            frame = view.requestAnimationFrame(watch);
          else stop();
        },
        { signal },
      );
      signal.addEventListener(
        'abort',
        /** Releases geometry owned by this placement fallback. */
        () => {
          stop();
          list.removeAttribute('data-action-menu-positioned');
          list.removeAttribute('data-action-menu-above');
          for (const prop of ['width', 'height', 'left', 'top'])
            list.style.removeProperty(`--local-action-menu-${prop}`);
        },
      );
      watch();
    }

    /**
     * Adds focus handling only where the list is a native popover.
     *
     * @param {HTMLElement} root - One action menu.
     */
    function enhance(root) {
      const toggle = root.querySelector('.js-action-menu__toggle');
      const list = root.querySelector('.js-action-menu__list');
      if (!toggle || !list?.hidePopover) return;
      const controller = new AbortController();
      const { signal } = controller;
      const doc = root.ownerDocument;
      const view = doc.defaultView;
      let frame;
      followButton(root, toggle, list, signal);

      root.addEventListener(
        'keydown',
        /**
         * Lets Tab and Shift+Tab move focus before checking the destination.
         *
         * @param {KeyboardEvent} event - Key pressed on the trigger or a choice.
         */
        (event) => {
          if (event.key !== 'Tab' || !isOpen(list)) return;
          view.cancelAnimationFrame(frame);
          frame = view.requestAnimationFrame(
            /** Dismisses the list without redirecting the browser's Tab stop. */
            () => {
              if (
                !event.defaultPrevented &&
                !list.contains(doc.activeElement) &&
                isOpen(list)
              )
                list.hidePopover();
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
          if (!isOpen(list)) return;
          for (const node of event.composedPath()) {
            if (node === list) return;
            if (
              node.localName !== 'button' &&
              !(node.localName === 'a' && node.hasAttribute('href'))
            )
              continue;
            if (node.disabled || node.getAttribute('aria-disabled') === 'true')
              return;
            list.hidePopover();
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
          if (isOpen(list)) list.hidePopover();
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
