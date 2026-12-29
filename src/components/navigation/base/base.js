/**
 * @file Coordinates CTA disclosures in .js-menu navigation.
 *
 * The .js-menu__toggle hooks identify disclosures owned by this menu.
 * data-menu-exclusive enables sibling and outside dismissal. The inline
 * value follows data-menu-mode. Open menus share a pointerdown listener
 * until the last one closes or unloads. A press never redirects focus.
 * Escape closes the nearest open disclosure and returns focus to its button.
 * Leaving the menu clears open panels, and closing a branch resets its
 * descendants unless data-menu-submenu-start="active-trail" keeps branch state.
 * A menu with data-menu-compact-width observes its available width, reports
 * data-menu-responsive-mode, and moves focus before or after hiding a control.
 * CTA owns aria-expanded and panel visibility through emulsify:set-expanded.
 * Closing panels become inert while a skin finishes its exit transition.
 * The emulsify:toggle event keeps .js-menu__fallback-label and responsive
 * state in sync when CTA attaches. Drupal.behaviors.emulsifyMenu uses the
 * emulsify-menu once key, releases observers and restores fallback labels.
 * Opt-in .js-menu__scroller rows show .js-menu__scroll buttons through
 * data-menu-scroll-state. The control wrapper's data-menu-scroll-direction
 * matches the scroller. Focus and emulsify:menu-reveal keep links in view.
 */

Drupal.behaviors.emulsifyMenu = (
  /**
   * Creates the behavior and keeps listener cleanup private.
   *
   * @returns {object} The Drupal attachment and cleanup methods.
   */
  () => {
    const menuSelector = '.js-menu';
    const toggleSelector = '.js-menu__toggle';
    const behaviorId = 'emulsify-menu';
    const listeners = new WeakMap();
    const openMenus = new WeakMap();
    const scrollUpdates = new WeakMap();
    const scrollerSelector = '.js-menu__scroller';
    const scrollButtonSelector = '.js-menu__scroll';
    const edgeTolerance = 1;

    /**
     * Includes the enclosing menu when Drupal attaches to a replaced subtree.
     *
     * @param {Document|DocumentFragment|Element} context - The Drupal attachment subtree.
     * @returns {Set<Element>} Menus affected by the attachment.
     */
    function menusIn(context) {
      const menus = new Set(context.querySelectorAll(menuSelector));
      const owner = context.closest?.(menuSelector);
      if (owner) menus.add(owner);
      return menus;
    }

    /**
     * Finds controls that this menu can update independently.
     *
     * @param {Element} menu - The menu whose controls are needed.
     * @returns {Element[]} The owned disclosure buttons.
     */
    function togglesFor(menu) {
      return [...menu.querySelectorAll(toggleSelector)].filter(
        /**
         * Leaves controls in nested menu instances to those instances.
         *
         * @param {Element} toggle - A candidate disclosure button.
         * @returns {boolean} Whether this menu owns the button.
         */
        (toggle) => toggle.closest(menuSelector) === menu,
      );
    }

    /**
     * Resolves an aria-controls target within the same menu.
     *
     * @param {Element} menu - The owning menu.
     * @param {Element} toggle - The button pointing to the panel.
     * @returns {HTMLElement|null} The panel when it belongs to this menu.
     */
    function panelFor(menu, toggle) {
      const panel = menu.ownerDocument.getElementById(
        toggle.getAttribute('aria-controls'),
      );
      return panel?.closest(menuSelector) === menu ? panel : null;
    }

    /**
     * Asks CTA to update a disclosure and its accessible state.
     *
     * @param {HTMLElement} toggle - The disclosure button.
     * @param {boolean} expanded - Whether to show its panel.
     */
    function requestExpanded(toggle, expanded) {
      toggle.dispatchEvent(
        new CustomEvent('emulsify:set-expanded', {
          detail: { expanded },
        }),
      );
    }

    /**
     * Inline Main and standalone dropdowns opt in. A compact menu or
     * a menu moved into a Header drawer keeps independent disclosures.
     *
     * @param {HTMLElement} menu - The navigation landmark.
     * @returns {boolean} Whether exclusivity applies in this layout.
     */
    function exclusive(menu) {
      const { menuExclusive, menuMode } = menu.dataset;
      return (
        menuExclusive === 'true' ||
        (menuExclusive === 'inline' && menuMode === 'inline')
      );
    }

    /**
     * Dismiss open branches without taking focus from the next target.
     *
     * @param {HTMLElement} menu - The navigation to dismiss.
     */
    function dismiss(menu) {
      for (const toggle of togglesFor(menu).reverse()) {
        if (
          !toggle.hidden &&
          (menu.dataset.menuSubmenuStart !== 'active-trail' ||
            toggle.dataset.menuToggle === 'root')
        ) {
          requestExpanded(toggle, false);
        }
      }
    }

    /**
     * Listen in capture so a target's handlers can still claim the press.
     *
     * @param {PointerEvent} event - A press in this document.
     */
    function outsidePress(event) {
      for (const menu of openMenus.get(event.currentTarget)) {
        if (exclusive(menu) && !event.composedPath().includes(menu))
          dismiss(menu);
      }
    }

    /**
     * Share one document listener across open menus and release it on
     * the last close, layout change or Drupal unload.
     *
     * @param {HTMLElement} menu - The navigation that changed.
     * @param {boolean} open - Whether it needs outside dismissal.
     */
    function trackOutside(menu, open) {
      const doc = menu.ownerDocument;
      let menus = openMenus.get(doc);
      if (open) {
        if (!menus) {
          menus = new Set();
          openMenus.set(doc, menus);
          doc.addEventListener('pointerdown', outsidePress, true);
        }
        menus.add(menu);
      } else if (menus?.delete(menu) && !menus.size) {
        doc.removeEventListener('pointerdown', outsidePress, true);
        openMenus.delete(doc);
      }
    }

    /**
     * Exclude the permanently visible inline root and any subtree Drupal
     * is about to remove.
     *
     * @param {HTMLElement} menu - The navigation that changed.
     * @param {Element} [unloading] - Subtree being detached.
     */
    function syncOutside(menu, unloading) {
      if (!menu.hasAttribute('data-menu-exclusive')) return;
      const active =
        exclusive(menu) &&
        togglesFor(menu).some(
          /**
           * Check for a visible, expanded button that remains attached.
           * @param {HTMLElement} toggle - An owned disclosure.
           * @returns {boolean} Whether it needs dismissal.
           */
          (toggle) =>
            !toggle.hidden &&
            !unloading?.contains(toggle) &&
            toggle.getAttribute('aria-expanded') === 'true',
        );
      trackOutside(menu, active);
    }

    /**
     * Keep one branch per list. On return from compact mode keep the
     * focused branch or the first one when focus is elsewhere.
     *
     * @param {HTMLElement} menu - The navigation that changed.
     * @param {Element} [preferred] - Newly opened button or focused control.
     */
    function reconcile(menu, preferred = menu.ownerDocument.activeElement) {
      if (!exclusive(menu)) return;
      const branches = new Map();
      for (const toggle of togglesFor(menu)) {
        if (toggle.hidden || toggle.getAttribute('aria-expanded') !== 'true')
          continue;
        const list = toggle.closest('.js-menu__list');
        const previous = branches.get(list);
        if (!previous) {
          branches.set(list, toggle);
          continue;
        }
        const replace =
          toggle === preferred || panelFor(menu, toggle)?.contains(preferred);
        const closing = replace ? previous : toggle;
        if (replace) branches.set(list, toggle);
        requestExpanded(closing, false);
        // Only the incoming panel should animate during a replacement.
        const panel = panelFor(menu, closing);
        for (const effect of panel?.getAnimations?.() ?? []) {
          if (effect.transitionProperty) effect.finish();
        }
      }
    }

    /**
     * Finds the label that serves as the unenhanced alternative to a toggle.
     *
     * @param {Element} toggle - The enhanced disclosure button.
     * @returns {Element|null} The fallback label when the markup supplies one.
     */
    function fallbackLabelFor(toggle) {
      return toggle.parentElement.querySelector(
        ':scope > .js-menu__fallback-label',
      );
    }

    /**
     * Finds a focus destination in the part of the tree that is still open.
     * @param {HTMLElement} menu - The menu gaining focus.
     * @param {HTMLElement} panel - The root panel that just became permanent.
     * @returns {HTMLElement} The current link, first visible link, or landmark.
     */
    function focusTargetFor(menu, panel) {
      let firstLink;
      for (const link of panel.querySelectorAll('.js-menu__link')) {
        let ancestor = link;
        while (ancestor !== panel && !ancestor.hidden) {
          ancestor = ancestor.parentElement;
        }
        if (ancestor !== panel) continue;
        if (link.getAttribute('aria-current') === 'page') return link;
        firstLink ??= link;
      }
      return firstLink ?? menu;
    }

    /**
     * Makes the root panel responsive when the template opts in.
     * @param {HTMLElement} menu - The menu whose assigned width is observed.
     * @param {AbortSignal} signal - Signal fired when this menu unloads.
     */
    function observeResponsiveMenu(menu, signal) {
      const compactWidth = Number(menu.dataset.menuCompactWidth);
      if (!Number.isInteger(compactWidth) || compactWidth < 1) return;

      const toggle = menu.querySelector(`:scope > ${toggleSelector}`);
      const panel = menu.querySelector(':scope > .js-menu__root-panel');
      if (!toggle || !panel) return;

      let ctaReady = !toggle.hidden;

      /** Makes links available and takes the root toggle out of the tab order. */
      function showWideMenu() {
        const focusWasOnToggle = menu.ownerDocument.activeElement === toggle;
        toggle.hidden = true;
        if (panel.hidden) requestExpanded(toggle, true);
        if (focusWasOnToggle) {
          focusTargetFor(menu, panel).focus({ preventScroll: true });
        }
      }

      /**
       * Keeps wide links exposed if CTA initializes after Base.
       * @param {CustomEvent} event - The root CTA state notification.
       */
      function handleToggle(event) {
        if (event.detail?.region !== panel) return;
        ctaReady = true;
        if (menu.dataset.menuResponsiveMode === 'wide') showWideMenu();
      }

      /** Changes disclosure state only when crossing the compact boundary. */
      function updateMode() {
        const width = menu.clientWidth;
        if (observer && !width) return;
        const mode = observer && width < compactWidth ? 'compact' : 'wide';
        if (menu.dataset.menuResponsiveMode === mode) return;
        menu.dataset.menuResponsiveMode = mode;

        // CTA's first notification confirms that state requests are live.
        if (!ctaReady) return;
        if (mode === 'wide') {
          showWideMenu();
          return;
        }

        toggle.hidden = false;
        if (panel.contains(menu.ownerDocument.activeElement)) {
          toggle.focus({ preventScroll: true });
        }
        requestExpanded(toggle, false);
      }

      toggle.addEventListener('emulsify:toggle', handleToggle, { signal });
      const observer =
        typeof ResizeObserver === 'undefined'
          ? null
          : new ResizeObserver(updateMode);
      observer?.observe(menu);
      updateMode();
      signal.addEventListener(
        'abort',
        /** Releases width observation. CTA restores the fallback panel markup. */
        () => {
          observer?.disconnect();
          delete menu.dataset.menuResponsiveMode;
        },
        { once: true },
      );
    }

    /**
     * Measures where a box starts and ends along the logical inline axis.
     * @param {Element} element - Scroller, item, or link to measure.
     * @param {number} sign - Physical direction of increasing inline position.
     * @returns {{start: number, end: number}} Inline coordinates.
     */
    function inlineEdges(element, sign) {
      const { left, right } = element.getBoundingClientRect();
      return sign === 1
        ? { start: left, end: right }
        : { start: -right, end: -left };
    }

    /**
     * Enhances an opted-in row while keeping native scrolling as the fallback.
     * @param {HTMLElement} menu - Menu that owns the scroller.
     * @param {AbortSignal} signal - Signal fired when the menu unloads.
     */
    function observeScrollMenu(menu, signal) {
      const { ownerDocument } = menu;
      const win = ownerDocument.defaultView;
      if (!menu.dataset.menuScrollStart || !win.ResizeObserver) return;

      let scroller;
      let list;
      let previous;
      let next;
      let frame = null;
      let revealTarget;
      let previousMax;
      let initialPosition;

      /**
       * Coalesces scroll, resize, and focus events into one update.
       */
      function schedule() {
        if (!signal.aborted && frame === null) {
          frame = win.requestAnimationFrame(sync);
        }
      }

      const observer = new win.ResizeObserver(schedule);

      /**
       * Reads the current position and the viewport left clear by its controls.
       * @returns {object} Scroll range, direction, and unobscured inline edges.
       */
      function measure() {
        const width = scroller.clientWidth;
        const max = scroller.scrollWidth - width;
        const sign =
          win.getComputedStyle(scroller).direction === 'rtl' ? -1 : 1;
        const position = Math.max(0, Math.min(max, sign * scroller.scrollLeft));
        const hasPrevious = position > edgeTolerance;
        const hasNext = max - position > edgeTolerance;
        const active = ownerDocument.activeElement;
        const { start, end } = inlineEdges(scroller, sign);
        return {
          max,
          sign,
          width,
          position,
          hasPrevious,
          hasNext,
          start:
            start +
            (hasPrevious || active === previous ? previous.offsetWidth : 0),
          end: end - (hasNext || active === next ? next.offsetWidth : 0),
        };
      }

      /**
       * Keeps boundary buttons available only while they hold focus.
       * @param {HTMLButtonElement} button - Control being updated.
       * @param {boolean} available - Whether it has farther content to show.
       */
      function syncButton(button, available) {
        button.setAttribute('aria-disabled', String(!available));
        button.disabled = !available && ownerDocument.activeElement !== button;
      }

      /**
       * Moves the row by an inline distance without scrolling any ancestor.
       * @param {object} bounds - Current row measurement.
       * @param {number} distance - Signed distance along the inline axis.
       * @param {string} behavior - Native scroll animation preference.
       */
      function scroll(bounds, distance, behavior) {
        const destination = Math.min(
          bounds.max,
          Math.max(0, bounds.position + distance),
        );
        if (destination !== bounds.position) {
          scroller.scrollTo({ left: destination * bounds.sign, behavior });
        }
      }

      /**
       * Updates observed elements after a fragment replaces the row or list.
       */
      function observeRow() {
        const current = [...menu.querySelectorAll(scrollerSelector)].find(
          /**
           * Keeps a nested menu's row under its own behavior.
           * @param {Element} row - Candidate scroller in this subtree.
           * @returns {boolean} Whether this menu owns the row.
           */
          (row) => row.closest(menuSelector) === menu,
        );
        const currentList = current?.firstElementChild;
        [previous, next] =
          current?.parentElement.querySelectorAll(
            `:scope > ${scrollButtonSelector}`,
          ) ?? [];
        if (current === scroller && currentList === list) return;
        if (current !== scroller) {
          delete menu.dataset.menuScrollState;
          previousMax = undefined;
        }
        observer.disconnect();
        scroller = current;
        list = currentList;
        if (scroller) observer.observe(scroller);
        if (list) observer.observe(list);
      }

      /**
       * Measures the row and reveals any link that requested visibility.
       */
      function sync() {
        frame = null;
        observeRow();
        if (!scroller?.clientWidth || !list || !previous || !next) return;

        previous.hidden = false;
        next.hidden = false;
        let bounds = measure();
        // Keep the arrows and fades in sync with the measured inline axis.
        scroller.parentElement.dataset.menuScrollDirection =
          bounds.sign === -1 ? 'rtl' : 'ltr';
        const initial = !menu.hasAttribute('data-menu-scroll-state');
        if (
          menu.dataset.menuScrollState === 'none' &&
          bounds.max > edgeTolerance
        ) {
          // A fitting row can leave its overflow visible to avoid clipping.
          // Restore scrolling before moving it to either boundary.
          menu.dataset.menuScrollState = 'end';
          bounds = measure();
        }
        const startAtEnd = menu.dataset.menuScrollStart === 'end';
        // A late font swap can put the current link behind a scroll button.
        // Follow it across resizes only until the reader scrolls or focuses.
        const followCurrent =
          !startAtEnd &&
          !revealTarget &&
          (initial ||
            (initialPosition !== undefined &&
              bounds.position === Math.min(initialPosition, bounds.max)));
        // A font or layout change can extend the row after its first measure.
        // Stay at the trailing edge only if the reader is still there.
        const stillAtEnd =
          !revealTarget &&
          bounds.max > previousMax &&
          Math.abs(bounds.position - previousMax) <= edgeTolerance;
        if (startAtEnd && (initial || stillAtEnd)) {
          scroll(bounds, bounds.max - bounds.position, 'instant');
          bounds = measure();
        } else if (followCurrent && bounds.max !== previousMax) {
          revealTarget = [...list.querySelectorAll('.js-menu__link')].find(
            /**
             * Recovers a selected link set before this behavior attached.
             * @param {HTMLElement} link - Link in the scroll row.
             * @returns {boolean} Whether the link is the current destination.
             */
            (link) =>
              ['page', 'location', 'true'].includes(
                link.getAttribute('aria-current'),
              ),
          );
        }

        if (revealTarget && list.contains(revealTarget)) {
          const { start, end } = inlineEdges(revealTarget, bounds.sign);
          const distance =
            start < bounds.start
              ? start - bounds.start
              : Math.max(0, end - bounds.end);
          scroll(bounds, distance, 'instant');
          bounds = measure();
        }
        revealTarget = null;
        initialPosition = followCurrent ? bounds.position : undefined;
        previousMax = bounds.max;

        const { hasPrevious, hasNext } = bounds;
        menu.dataset.menuScrollState = hasPrevious
          ? hasNext
            ? 'both'
            : 'start'
          : hasNext
            ? 'end'
            : 'none';
        syncButton(previous, hasPrevious);
        syncButton(next, hasNext);
      }

      /**
       * Reveals the first hidden item in the direction of an activated control.
       * @param {MouseEvent} event - Click inside this menu.
       */
      function onScrollButton(event) {
        const button = event.target.closest?.(scrollButtonSelector);
        if (!button || (button !== previous && button !== next)) return;
        const forward = button.dataset.menuScroll === 'next';
        const bounds = measure();
        if (!(forward ? bounds.hasNext : bounds.hasPrevious)) return;

        const items = [...list.children];
        if (!forward) items.reverse();
        let distance = 0;
        for (const item of items) {
          const { start, end } = inlineEdges(item, bounds.sign);
          distance = forward ? end - bounds.end : start - bounds.start;
          if (forward ? distance > edgeTolerance : distance < -edgeTolerance) {
            break;
          }
          distance = 0;
        }
        const motion =
          typeof __EMULSIFY_STRUCTURE_ONLY__ !== 'undefined' ||
          document.head.dataset.emulsifySkin === 'none' ||
          win.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!forward) previousMax = undefined;
        scroll(
          bounds,
          distance || (forward ? 0.75 : -0.75) * bounds.width,
          motion ? 'instant' : 'smooth',
        );
        schedule();
      }

      /**
       * Reveals a link when it receives focus or a custom reveal request.
       * @param {Event} event - Focus or reveal event inside this menu.
       */
      function onReveal(event) {
        const { target } = event;
        if (
          target.tagName !== 'A' ||
          target.closest(menuSelector) !== menu ||
          !target.closest(scrollerSelector)
        )
          return;
        revealTarget = target;
        schedule();
      }

      menu.addEventListener('click', onScrollButton, { signal });
      menu.addEventListener('focusin', onReveal, { signal });
      menu.addEventListener('focusout', schedule, { signal });
      menu.addEventListener('emulsify:menu-reveal', onReveal, {
        signal,
        capture: true,
      });
      menu.addEventListener('scroll', schedule, {
        signal,
        capture: true,
        passive: true,
      });
      ownerDocument.fonts?.ready.then(schedule);
      scrollUpdates.set(menu, schedule);
      signal.addEventListener(
        'abort',
        /**
         * Restores the server-rendered controls and releases queued work.
         */
        () => {
          observer.disconnect();
          if (frame !== null) win.cancelAnimationFrame(frame);
          delete menu.dataset.menuScrollState;
          if (scroller?.parentElement) {
            delete scroller.parentElement.dataset.menuScrollDirection;
          }
          scrollUpdates.delete(menu);
          for (const button of [previous, next]) {
            if (!button) continue;
            button.hidden = true;
            button.disabled = true;
            button.setAttribute('aria-disabled', 'true');
          }
        },
        { once: true },
      );
    }

    /**
     * Delegates menu events through one controller for unload cleanup.
     *
     * @param {Element} menu - The menu that owns these listeners.
     */
    function attachListeners(menu) {
      const controller = new AbortController();
      listeners.set(menu, controller);
      const options = { signal: controller.signal };
      const preserveSubmenus = menu.dataset.menuSubmenuStart === 'active-trail';

      // Only a panel that was open has an exit. Leave initial and
      // project-supplied inert states alone, in either attachment order.
      const opened = new Set();
      const exits = new WeakMap();
      controller.signal.addEventListener(
        'abort',
        /** Restore panels for a later attachment or no-script rendering. */
        () => {
          trackOutside(menu, false);
          for (const region of opened) region.inert = false;
        },
      );
      for (const toggle of togglesFor(menu)) {
        const panel = panelFor(menu, toggle);
        if (
          !toggle.hidden &&
          panel &&
          !panel.inert &&
          toggle.getAttribute('aria-expanded') === 'true'
        ) {
          opened.add(panel);
        }
        const label = fallbackLabelFor(toggle);
        if (label && !toggle.hidden) label.hidden = true;
      }
      menu.addEventListener(
        'emulsify:toggle',
        /**
         * Hides the fallback label and resets branches of a closed panel.
         *
         * @param {CustomEvent} event - The notification from CTA.
         */
        (event) => {
          const toggle = event.target;
          if (
            !toggle.matches?.(toggleSelector) ||
            toggle.closest(menuSelector) !== menu
          ) {
            return;
          }
          const { expanded, region } = event.detail;
          if (expanded && !region.inert) opened.add(region);
          if (opened.has(region)) {
            exits.delete(region);
            region.inert = !expanded;
            if (
              !expanded &&
              region.getAnimations &&
              !CSS.supports('overlay: auto')
            ) {
              const fade = region.getAnimations().find(
                /**
                 * Find the list's exit, excluding nested controls.
                 *
                 * @param {Animation} effect - An effect on the list.
                 * @returns {boolean} Whether it fades the list.
                 */
                (effect) => effect.transitionProperty === 'opacity',
              );

              /** An interrupted exit must not clear a subsequent one. */
              function finish() {
                if (exits.get(region) !== fade) return;
                exits.delete(region);
                if (!controller.signal.aborted && region.hidden)
                  region.inert = false;
              }

              if (fade) {
                exits.set(region, fade);
                fade.finished.then(finish, finish);
              } else region.inert = false;
            }
          }
          if (expanded && !toggle.hidden) reconcile(menu, toggle);
          syncOutside(menu);
          // A hidden root toggle can reopen its panel on a wide viewport.
          if (toggle.hidden) return;
          const label = fallbackLabelFor(toggle);
          if (label) label.hidden = true;
          if (!expanded && !preserveSubmenus) {
            for (const child of togglesFor(menu).reverse()) {
              // Inline mega columns have hidden buttons and permanently open lists.
              if (!child.hidden && region.contains(child))
                requestExpanded(child, false);
            }
          }
        },
        options,
      );

      menu.addEventListener(
        'keydown',
        /**
         * Gives an open disclosure within this menu first claim on Escape.
         *
         * @param {KeyboardEvent} event - A keystroke that reached the menu.
         */
        (event) => {
          if (event.key !== 'Escape' || event.defaultPrevented) return;
          if (event.target.closest?.(menuSelector) !== menu) return;

          // Iterate in reverse document order to close the innermost panel first.
          const openToggle = togglesFor(menu)
            .reverse()
            .find(
              /**
               * Locates an open toggle that owns the focused control.
               *
               * @param {HTMLElement} toggle - A candidate disclosure button.
               * @returns {boolean} Whether focus is on the toggle or within its panel.
               */
              (toggle) =>
                !toggle.hidden &&
                toggle.getAttribute('aria-expanded') === 'true' &&
                (toggle === event.target ||
                  panelFor(menu, toggle)?.contains(event.target)),
            );
          if (!openToggle) return;

          event.preventDefault();
          // Leave ancestor handlers alone so one key closes one disclosure.
          event.stopPropagation();
          requestExpanded(openToggle, false);
          openToggle.focus();
        },
        options,
      );

      menu.addEventListener(
        'focusout',
        /**
         * Clears open panels when focus moves to another part of the page.
         *
         * @param {FocusEvent} event - The transition from the current focus.
         */
        (event) => {
          if (!event.relatedTarget || menu.contains(event.relatedTarget))
            return;
          dismiss(menu);
        },
        options,
      );
      // Changing layout can keep the root expanded without a CTA event.
      if (menu.dataset.menuExclusive === 'inline') {
        const observer = new MutationObserver(
          /** Reconcile branches after a move into or out of compact mode. */
          () => {
            reconcile(menu);
            syncOutside(menu);
          },
        );
        observer.observe(menu, { attributeFilter: ['data-menu-mode'] });
        controller.signal.addEventListener(
          'abort',
          /** Stop observing the layout of a detached menu. */
          () => {
            observer.disconnect();
          },
        );
      }
      observeResponsiveMenu(menu, controller.signal);
      observeScrollMenu(menu, controller.signal);
    }

    return {
      /**
       * Adds delegated listeners once per menu.
       *
       * @param {Document|DocumentFragment|Element} context - The Drupal attachment subtree.
       */
      attach(context) {
        const menus = [...menusIn(context)];
        once(behaviorId, menus).forEach(attachListeners);
        for (const menu of menus) {
          reconcile(menu);
          syncOutside(menu);
          scrollUpdates.get(menu)?.();
        }
      },

      /**
       * Restores static labels when Drupal unloads a menu.
       *
       * @param {Document|DocumentFragment|Element} context - The subtree being detached.
       * @param {object} settings - The Drupal settings supplied with detach.
       * @param {string} trigger - The Drupal lifecycle reason for detachment.
       */
      detach(context, settings, trigger) {
        if (trigger !== 'unload') return;
        const menus = [...menusIn(context)].filter(
          /**
           * Preserves ancestor menus when Drupal removes only a child.
           *
           * @param {Element} menu - A menu found during context discovery.
           * @returns {boolean} Whether the menu is part of the unloaded subtree.
           */
          (menu) => {
            if (context.contains(menu)) return true;
            syncOutside(menu, context);
            scrollUpdates.get(menu)?.();
            return false;
          },
        );
        once.remove(behaviorId, menus).forEach(
          /**
           * Removes delegated listeners and exposes fallback labels.
           *
           * @param {Element} menu - An enhanced menu being unloaded.
           */
          (menu) => {
            listeners.get(menu)?.abort();
            listeners.delete(menu);
            for (const toggle of togglesFor(menu)) {
              const label = fallbackLabelFor(toggle);
              if (label) label.hidden = false;
            }
          },
        );
      },
    };
  }
)();
