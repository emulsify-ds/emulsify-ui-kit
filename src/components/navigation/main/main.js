/**
 * @file Switches .js-main-nav between inline and compact layouts as space changes.
 *
 * Menus opt in with data-menu-collapse-on-overflow. The behavior measures
 * .js-menu__list within .js-menu__root-panel and updates .js-menu__toggle.
 * It writes data-menu-measuring during measurement and data-menu-mode on
 * a layout change. It asks CTA to set the root panel state with
 * emulsify:set-expanded and keeps keyboard focus on a visible control.
 * The emulsify:toggle listener hides the inline root button if CTA attaches
 * later and places open submenus under their item. A data-menu-mega list
 * spans the viewport below Header or Main. data-main-switch marks a replacement.
 * Drupal.behaviors.emulsifyMainNav uses once() and releases scroll, resize,
 * font and direction listeners on unload.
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
    const compactTrees = new WeakMap();
    const openMega = new WeakMap();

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
     * Keep a list open inline and return its disclosure to CTA in compact mode.
     *
     * @param {HTMLElement} toggle - The button controlling the list.
     * @param {boolean} inline - Whether the menu fits inline.
     */
    function syncToggle(toggle, inline) {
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
     * Identify a top-level list that opts in to the wider layout.
     * @param {HTMLElement} panel - A disclosure panel.
     * @returns {boolean} Whether it uses the mega layout.
     */
    function isMega(panel) {
      return panel.hasAttribute('data-menu-mega');
    }

    /**
     * Replace the nested disclosure with its label and expose its list.
     * CTA can attach before or after Main.
     *
     * @param {HTMLElement} button - A disclosure below the top level.
     */
    function exposeList(button) {
      syncToggle(button, true);
      const label = button.parentElement.querySelector(
        '.js-menu__fallback-label',
      );
      if (label) label.hidden = false;
    }

    /**
     * Group loose links where the first one occurred. Retain the original
     * nodes and order so the drawer can reuse every disclosure and listener.
     *
     * @param {HTMLElement} panel - An inline mega panel.
     */
    function groupColumns(panel) {
      if (compactTrees.has(panel)) return;
      const columns = panel.querySelector(':scope > .js-menu__columns');
      const items = [...columns.children];
      const headings = [];
      const expanded = new Set();
      const doc = panel.ownerDocument;
      const column = doc.createElement('li');
      const links = doc.createElement('ul');
      links.setAttribute('role', 'list');
      links.className = 'base-menu__list';
      column.append(links);
      for (const item of items) {
        if (item.querySelector(':scope > .js-menu__list')) {
          const label = item.firstElementChild;
          label.setAttribute('role', 'heading');
          label.setAttribute('aria-level', '2');
          headings.push(label);
        } else {
          if (!column.parentElement) item.before(column);
          links.append(item);
        }
      }
      for (const button of panel.querySelectorAll('.js-menu__toggle')) {
        if (!button.hidden && button.getAttribute('aria-expanded') === 'true') {
          expanded.add(button);
        }
        exposeList(button);
      }
      compactTrees.set(panel, { items, headings, column, expanded });
    }

    /**
     * Return to the server order and restore the compact disclosures.
     *
     * @param {HTMLElement} panel - A panel leaving inline mode.
     */
    function ungroupColumns(panel) {
      const tree = compactTrees.get(panel);
      if (!tree) return;
      compactTrees.delete(panel);
      for (const label of tree.headings) {
        label.removeAttribute('role');
        label.removeAttribute('aria-level');
      }
      if (tree.column.parentElement) {
        tree.column.parentElement.append(...tree.items);
        tree.column.remove();
      }
      for (const button of panel.querySelectorAll('.js-menu__toggle')) {
        if (tree.expanded.has(button)) button.hidden = false;
        else syncToggle(button, false);
        const label = button.parentElement.querySelector(
          '.js-menu__fallback-label',
        );
        if (label) label.hidden = !button.hidden;
      }
    }

    /**
     * Fit the panel to the viewport below Header or Main. All offsets
     * are relative to Main, even when branding pushes it away from the edge.
     * @param {HTMLElement} menu - The containing block.
     * @param {HTMLElement} panel - The open top-level list.
     */
    function placeMega(menu, panel) {
      const { documentElement, defaultView } = menu.ownerDocument;
      const nav = menu.getBoundingClientRect();
      const bounds = menu.closest('.js-header')?.getBoundingClientRect() ?? nav;
      const rtl = defaultView.getComputedStyle(panel).direction === 'rtl';
      // Use the layout viewport so a scrollbar never adds horizontal overflow.
      const width = documentElement.clientWidth;
      const start = rtl ? nav.right - width : -nav.left;
      const height = Math.max(0, documentElement.clientHeight - bounds.bottom);
      panel.style.setProperty('--local-main-panel-start', `${start}px`);
      panel.style.setProperty(
        '--local-main-panel-top',
        `${bounds.bottom - nav.top}px`,
      );
      panel.style.setProperty('--local-main-panel-width', `${width}px`);
      panel.style.setProperty('--local-main-panel-height', `${height}px`);
      panel.style.setProperty('--local-main-panel-edge', 'center');
    }

    /**
     * Only listen for scroll while a mega panel is open. The available
     * height can change as the header reaches its sticky position.
     * @param {HTMLElement} menu - The Main navigation instance.
     * @param {HTMLElement} [panel] - Its visible mega panel, if any.
     */
    function trackMega(menu, panel) {
      const previous = openMega.get(menu);
      if (previous?.panel === panel) return;
      const win = menu.ownerDocument.defaultView;
      if (previous) {
        win.removeEventListener('scroll', previous.reposition, true);
        openMega.delete(menu);
      }
      if (!panel) return;
      /**
       * Ignore scrolling inside the panel itself.
       * @param {Event} event - A scroll in this document.
       */
      function reposition(event) {
        if (event.target !== panel) placeMega(menu, panel);
      }
      openMega.set(menu, { panel, reposition });
      win.addEventListener('scroll', reposition, {
        capture: true,
        passive: true,
      });
    }

    /**
     * Restore in-flow panels in compact mode and on Drupal unload.
     * @param {HTMLElement} menu - The Main navigation instance.
     */
    function resetPanels(menu) {
      trackMega(menu);
      for (const panel of floatingPanels(menu)) {
        ungroupColumns(panel);
        panel.removeAttribute('data-main-switch');
        for (const prop of ['start', 'top', 'width', 'height', 'edge']) {
          panel.style.removeProperty(`--local-main-panel-${prop}`);
        }
      }
    }

    /**
     * Aligns each floating list to its item, flipping at the viewport edge.
     *
     * @param {HTMLElement} menu - The containing block for the floating lists.
     */
    function placePanels(menu) {
      if (menu.dataset.menuMode !== 'inline') return;
      const { documentElement, defaultView } = menu.ownerDocument;
      let mega;
      for (const panel of floatingPanels(menu)) {
        if (panel.hidden) continue;
        // Measure the full panel even while its entrance scales it.
        const width = panel.offsetWidth;
        if (!width) continue;
        if (isMega(panel)) {
          placeMega(menu, panel);
          mega = panel;
          continue;
        }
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
      trackMega(menu, mega);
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
      if (mode === 'inline' && menu.dataset.menuLayout === 'mega') {
        for (const group of floatingPanels(menu)) {
          if (isMega(group)) groupColumns(group);
        }
      }
      if (menu.dataset.menuMode === mode) {
        placePanels(menu);
        return;
      }

      const active = menu.ownerDocument.activeElement;
      menu.dataset.menuMode = mode;
      if (mode === 'compact') resetPanels(menu);
      syncToggle(toggle, mode === 'inline');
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
             * Mark the incoming panel before Base closes the previous one
             * and flushes styles for its exit.
             * @param {CustomEvent} event - A disclosure notification from CTA.
             */
            const markSwitch = (event) => {
              const panel = event.detail?.region;
              if (
                !panel ||
                !isMega(panel) ||
                panel.closest('.js-menu') !== menu
              )
                return;
              const previous = openMega.get(menu)?.panel;
              panel.toggleAttribute(
                'data-main-switch',
                event.detail.expanded && !!previous && previous !== panel,
              );
            };
            menu.addEventListener('emulsify:toggle', markSwitch, true);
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
              if (toggle.closest('.js-menu__columns')) {
                exposeList(toggle);
                return;
              }
              if (toggle.parentElement === menu) syncToggle(toggle, true);
              if (event.detail.expanded || isMega(event.detail.region)) {
                placePanels(menu);
              }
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
            const header = menu.closest('.js-header');
            if (header && floatingPanels(menu).some(isMega)) {
              observer.observe(header);
            }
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
                menu.removeEventListener('emulsify:toggle', markSwitch, true);
                resetPanels(menu);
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
