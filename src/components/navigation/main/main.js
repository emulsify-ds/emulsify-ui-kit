/**
 * @file Switches .js-main-nav between inline and compact layouts as space changes.
 *
 * Menus opt in with data-menu-collapse-on-overflow. The behavior measures
 * .js-menu__list within .js-menu__root-panel and updates .js-menu__toggle.
 * It writes data-menu-measuring during measurement and data-menu-mode on
 * a layout change. It asks CTA to set the root panel state with
 * emulsify:set-expanded and keeps keyboard focus on a visible control.
 * The emulsify:toggle listener hides the inline root button if CTA attaches
 * later and places open submenus under their item. Drupal.behaviors.emulsifyMainNav
 * uses once() and releases resize, font and direction listeners on unload.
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
     * Finds only the root items' panels. Deeper lists stay in the flow.
     * @param {HTMLElement} menu - The Main navigation instance.
     * @returns {HTMLElement[]} First-level submenu panels.
     */
    function floatingPanels(menu) {
      const list = menu.querySelector(
        ':scope > .js-menu__root-panel > .js-menu__list',
      );
      const panels = [];
      for (const item of list?.children ?? []) {
        const panel = item.querySelector(':scope > .js-menu__list');
        if (panel) panels.push(panel);
      }
      return panels;
    }

    /**
     * Aligns each floating list to its item, flipping at the viewport edge.
     *
     * @param {HTMLElement} menu - The containing block for the floating lists.
     */
    function placePanels(menu) {
      if (menu.dataset.menuMode !== 'inline') return;
      const { documentElement, defaultView } = menu.ownerDocument;
      for (const panel of floatingPanels(menu)) {
        if (panel.hidden) continue;
        // Measure the full panel even while its entrance scales it.
        const width = panel.offsetWidth;
        if (!width) continue;
        const viewport = documentElement.clientWidth;
        const rtl = defaultView.getComputedStyle(panel).direction === 'rtl';
        const item = panel.parentElement.getBoundingClientRect();
        const nav = menu.getBoundingClientRect();
        const origin = rtl ? viewport - nav.right : nav.left;
        const start = rtl ? viewport - item.right : item.left;
        const end = rtl ? viewport - item.left : item.right;
        const flip = start + width > viewport;
        // On a narrow viewport neither alignment may fit.
        const offset = Math.max(
          0,
          Math.min(flip ? end - width : start, viewport - width),
        );
        panel.style.setProperty(
          '--local-main-panel-start',
          `${offset - origin}px`,
        );
        panel.style.setProperty(
          '--local-main-panel-edge',
          flip !== rtl ? 'right' : 'left',
        );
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
      if (menu.dataset.menuMode === mode) {
        placePanels(menu);
        return;
      }

      const active = menu.ownerDocument.activeElement;
      menu.dataset.menuMode = mode;
      syncRootToggle(toggle, mode === 'inline');
      placePanels(menu);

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
             * Keeps the inline root open and positions newly disclosed panels.
             *
             * @param {CustomEvent} event - A notification from CTA.
             */
            const onToggle = (event) => {
              const toggle = event.target;
              if (
                menu.dataset.menuMode !== 'inline' ||
                toggle.closest('.js-menu') !== menu ||
                !toggle.matches('.js-menu__toggle')
              ) {
                return;
              }
              if (toggle.parentElement === menu) syncRootToggle(toggle, true);
              if (event.detail.expanded) placePanels(menu);
            };
            menu.addEventListener('emulsify:toggle', onToggle);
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
            // A centered menu can move without changing its own width.
            const win = menu.ownerDocument.defaultView;
            /** Recheck viewport edges when the viewport or direction changes. */
            const reposition = () => {
              placePanels(menu);
            };
            const direction = new MutationObserver(reposition);
            for (let node = menu; node; node = node.parentElement) {
              direction.observe(node, { attributeFilter: ['dir'] });
            }
            observer.observe(menu);
            win.addEventListener('resize', reposition);
            fonts?.addEventListener?.('loadingdone', onFontsLoaded);
            cleanups.set(
              menu,
              /**
               * Releases observers and listeners that could retain a removed menu.
               */
              () => {
                observer.disconnect();
                direction.disconnect();
                win.removeEventListener('resize', reposition);
                fonts?.removeEventListener?.('loadingdone', onFontsLoaded);
                menu.removeEventListener('emulsify:toggle', onToggle);
                for (const panel of floatingPanels(menu)) {
                  panel.style.removeProperty('--local-main-panel-start');
                  panel.style.removeProperty('--local-main-panel-edge');
                }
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
