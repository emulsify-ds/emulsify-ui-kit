/**
 * @file Fits .js-section navigation to its available width.
 *
 * Base renders .js-menu__toggle, .js-menu__root-panel, and .js-menu__link.
 * CTA owns the panel and aria-expanded through the disclosure events.
 * Section reports data-section-mode and transfers focus when resizing hides
 * the active element. Base handles Escape and focus leaving a compact menu.
 * Drupal.behaviors.emulsifySection uses the emulsify-section once key and
 * disconnects observers and listeners on unload.
 */

Drupal.behaviors.emulsifySection = (
  /**
   * Registers responsive behavior for each section menu.
   * @returns {object} Drupal lifecycle methods.
   */
  () => {
    const selector = '.js-section';
    const onceId = 'emulsify-section';
    const compactWidth = 360;
    const cleanups = new WeakMap();

    /**
     * Finds section menus in a behavior context, including the context itself.
     * @param {Document|DocumentFragment|Element} context - Affected subtree.
     * @returns {Element[]} Menus in the subtree.
     */
    function menusIn(context) {
      const menus = [...context.querySelectorAll(selector)];
      if (context.matches?.(selector)) menus.unshift(context);
      return menus;
    }

    /**
     * Enhances one section menu using its own assigned width.
     * @param {HTMLElement} menu - The section navigation landmark.
     */
    function enhance(menu) {
      const toggle = menu.querySelector(':scope > .js-menu__toggle');
      const panel = menu.querySelector(':scope > .js-menu__root-panel');
      if (!toggle || !panel) return;

      let ctaReady = !toggle.hidden;

      /**
       * Asks CTA to update the root panel and its accessible state.
       * @param {boolean} expanded - Whether the root panel should be shown.
       */
      function requestExpanded(expanded) {
        toggle.dispatchEvent(
          new CustomEvent('emulsify:set-expanded', { detail: { expanded } }),
        );
      }

      /** Makes links available and removes the compact trigger from focus order. */
      function showWideMenu() {
        const focusWasOnToggle = menu.ownerDocument.activeElement === toggle;
        toggle.hidden = true;
        if (panel.hidden) requestExpanded(true);
        if (focusWasOnToggle) {
          const links = [...panel.querySelectorAll('.js-menu__link')];
          const focusTarget =
            links.find(
              /**
               * Prefers the current link when there is one.
               * @param {HTMLAnchorElement} link - A destination in the section.
               * @returns {boolean} Whether this link points to the current page.
               */
              (link) => link.getAttribute('aria-current') === 'page',
            ) ??
            links[0] ??
            menu;
          focusTarget.focus({ preventScroll: true });
        }
      }

      /**
       * Keeps wide links exposed if CTA initializes after Section.
       * @param {CustomEvent} event - The CTA disclosure state notification.
       */
      function handleToggle(event) {
        if (event.detail?.region !== panel) return;
        ctaReady = true;
        if (menu.dataset.sectionMode === 'wide') showWideMenu();
      }

      /** Applies the layout at the compact boundary without resetting user state on each resize. */
      function updateMode() {
        const width = menu.clientWidth;
        if (observer && !width) return;
        const mode = observer && width < compactWidth ? 'compact' : 'wide';
        if (menu.dataset.sectionMode === mode) return;
        menu.dataset.sectionMode = mode;

        // CTA's first notification confirms that its state requests are live.
        if (!ctaReady) return;
        if (mode === 'wide') {
          showWideMenu();
          return;
        }

        toggle.hidden = false;
        if (panel.contains(menu.ownerDocument.activeElement)) {
          toggle.focus({ preventScroll: true });
        }
        requestExpanded(false);
      }

      toggle.addEventListener('emulsify:toggle', handleToggle);
      const observer =
        typeof ResizeObserver === 'undefined'
          ? null
          : new ResizeObserver(updateMode);
      observer?.observe(menu);
      updateMode();

      cleanups.set(
        menu,
        /** Relinquishes responsive state. CTA restores the server disclosure markup. */
        () => {
          observer?.disconnect();
          toggle.removeEventListener('emulsify:toggle', handleToggle);
          delete menu.dataset.sectionMode;
        },
      );
    }

    return {
      /**
       * Observes menus once, including menus attached as a context root.
       * @param {Document|DocumentFragment|Element} context - Subtree being attached.
       */
      attach(context) {
        once(onceId, menusIn(context)).forEach(enhance);
      },

      /**
       * Releases observers when the associated menu is removed.
       * @param {Document|DocumentFragment|Element} context - Subtree being detached.
       * @param {object} settings - Drupal settings.
       * @param {string} trigger - Drupal lifecycle reason.
       */
      detach(context, settings, trigger) {
        if (trigger !== 'unload') return;
        for (const menu of once.remove(onceId, menusIn(context))) {
          cleanups.get(menu)?.();
          cleanups.delete(menu);
        }
      },
    };
  }
)();
