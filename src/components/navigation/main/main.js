/**
 * @file Switches .js-main-nav between inline and compact layouts as space changes.
 *
 * Menus opt in with data-menu-collapse-on-overflow. The behavior measures
 * .js-menu__list within .js-menu__root-panel and updates .js-menu__toggle.
 * It writes data-menu-measuring during measurement and data-menu-mode on
 * a layout change. It asks CTA to set the root panel state with
 * emulsify:set-expanded and keeps keyboard focus on a visible control.
 * The emulsify:toggle listener hides the inline root button if CTA attaches later.
 * Drupal.behaviors.emulsifyMainNav uses once() to own one observer per menu.
 */

Drupal.behaviors.emulsifyMainNav = (
  /**
   * Creates the overflow behavior and keeps per-menu cleanup callbacks private.
   *
   * @returns {object} The Drupal attachment and cleanup methods.
   */
  () => {
    const selector = '.js-main-nav';
    const behaviorId = 'emulsify-main-nav';
    const cleanups = new WeakMap();

    /**
     * Finds the opt-in menus affected by a Drupal lifecycle context.
     *
     * @param {Document|DocumentFragment|Element} context - The affected subtree.
     * @returns {Element[]} Menus that can switch to a compact layout.
     */
    function menusIn(context) {
      const menus = new Set(context.querySelectorAll(selector));
      const owner = context.closest?.(selector);
      if (owner) menus.add(owner);
      return [...menus].filter(
        /**
         * Leaves fixed-layout menus under their default disclosure behavior.
         *
         * @param {HTMLElement} menu - A main navigation candidate.
         * @returns {boolean} Whether overflow handling is enabled.
         */
        (menu) => menu.dataset.menuCollapseOnOverflow !== undefined,
      );
    }

    /**
     * Shows the root button in compact mode and asks CTA to fit the panel to the mode.
     *
     * @param {HTMLElement} toggle - The button controlling the root panel.
     * @param {boolean} inline - Whether the menu fits inline.
     */
    function syncRootToggle(toggle, inline) {
      // A close caused by resizing keeps its submenus open while the root is hidden.
      if (inline && !toggle.hidden) toggle.hidden = true;
      if (toggle.getAttribute('aria-expanded') !== String(inline)) {
        toggle.dispatchEvent(
          new CustomEvent('emulsify:set-expanded', {
            detail: { expanded: inline },
          }),
        );
      }
      // Leave the server fallback alone when CTA has yet to apply the request.
      if (!inline && toggle.getAttribute('aria-expanded') === 'false') {
        toggle.hidden = false;
      }
    }

    /**
     * Fits a menu to its container while retaining usable keyboard focus.
     *
     * @param {HTMLElement} menu - The navigation instance to measure.
     */
    function updateMode(menu) {
      const panel = menu.querySelector(':scope > .js-menu__root-panel');
      const toggle = menu.querySelector(':scope > .js-menu__toggle');
      const list = panel?.querySelector(':scope > .js-menu__list');
      const available = menu.clientWidth;
      if (!list || !toggle || !available) return;

      // Measure the actual links in their inline layout, even under a closed toggle.
      menu.dataset.menuMeasuring = 'true';
      const needed = list.getBoundingClientRect().width;
      delete menu.dataset.menuMeasuring;

      const mode = needed > available ? 'compact' : 'inline';
      if (menu.dataset.menuMode === mode) return;

      const active = menu.ownerDocument.activeElement;
      menu.dataset.menuMode = mode;
      syncRootToggle(toggle, mode === 'inline');

      // Move focus when the active control is about to leave the tab sequence.
      if (mode === 'compact' && panel.contains(active)) {
        toggle.focus();
      } else if (mode === 'inline' && active === toggle) {
        [...list.querySelectorAll('.js-menu__link, .js-menu__toggle')]
          .find(
            /**
             * Chooses an exposed control to receive focus in inline mode.
             *
             * @param {HTMLElement} control - A link or disclosure control.
             * @returns {boolean} Whether the control is available for focus.
             */
            (control) => !control.hidden,
          )
          ?.focus();
      }
    }

    return {
      /**
       * Observes new menus and remeasures affected menus after content updates.
       *
       * @param {Document|DocumentFragment|Element} context - The Drupal attachment subtree.
       */
      attach(context) {
        const menus = menusIn(context);
        // Keep observation per menu so AJAX updates can remeasure without adding listeners.
        once(behaviorId, menus).forEach(
          /**
           * Observes the size and font metrics that affect whether links fit.
           *
           * @param {Element} menu - The newly processed navigation instance.
           */
          (menu) => {
            /**
             * Keeps an inline root panel open when CTA attaches after Main.
             *
             * @param {CustomEvent} event - A notification from CTA.
             */
            const keepInlinePanelOpen = (event) => {
              const toggle = event.target;
              if (
                menu.dataset.menuMode !== 'inline' ||
                toggle.parentElement !== menu ||
                !toggle.matches('.js-menu__toggle')
              ) {
                return;
              }
              syncRootToggle(toggle, true);
            };
            menu.addEventListener('emulsify:toggle', keepInlinePanelOpen);
            const observer = new ResizeObserver(
              /**
               * Refits navigation when its available width changes.
               *
               * @returns {void}
               */
              () => updateMode(menu),
            );
            const fonts = menu.ownerDocument.fonts;
            /**
             * Remeasures link widths after font loading changes text metrics.
             *
             * @returns {void}
             */
            const onFontsLoaded = () => updateMode(menu);
            observer.observe(menu);
            fonts?.addEventListener?.('loadingdone', onFontsLoaded);
            cleanups.set(
              menu,
              /**
               * Releases observers and listeners that could retain a removed menu.
               */
              () => {
                observer.disconnect();
                fonts?.removeEventListener?.('loadingdone', onFontsLoaded);
                menu.removeEventListener(
                  'emulsify:toggle',
                  keepInlinePanelOpen,
                );
              },
            );
          },
        );
        menus.forEach(updateMode);
      },
      /**
       * Releases observers and allows a detached menu to initialize again later.
       *
       * @param {Document|DocumentFragment|Element} context - The subtree being detached.
       * @param {object} settings - The Drupal settings supplied with detach.
       * @param {string} trigger - The Drupal lifecycle reason for detachment.
       */
      detach(context, settings, trigger) {
        if (trigger !== 'unload') return;
        const menus = menusIn(context).filter(
          /**
           * Keeps ancestor menus active when only one child subtree is removed.
           *
           * @param {Element} menu - A menu found during discovery.
           * @returns {boolean} Whether this menu is being unloaded.
           */
          (menu) => context.contains(menu),
        );
        once.remove(behaviorId, menus).forEach(
          /**
           * Clears stored cleanup and layout state for a removed menu.
           *
           * @param {HTMLElement} menu - The enhanced menu being unloaded.
           */
          (menu) => {
            cleanups.get(menu)?.();
            cleanups.delete(menu);
            delete menu.dataset.menuMode;
          },
        );
      },
    };
  }
)();
