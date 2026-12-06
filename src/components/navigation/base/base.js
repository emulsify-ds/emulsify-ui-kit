/**
 * @file Manages .js-menu disclosures and their .js-menu__toggle buttons.
 *
 * Native buttons drive aria-expanded and the panel identified by aria-controls.
 * Escape closes the nearest open disclosure and returns focus to its button.
 * data-menu-toggle distinguishes root and submenu actions, while
 * data-menu-collapse-on-overflow hands the root control to Main Navigation.
 * Drupal.behaviors.emulsifyMenu uses separate once() keys for menus and toggles.
 */

Drupal.behaviors.emulsifyMenu = (
  /**
   * Creates the menu disclosure behavior and its listener registry.
   *
   * @returns {object} The Drupal attachment and cleanup methods.
   */
  () => {
    const menuSelector = '.js-menu';
    const toggleSelector = '.js-menu__toggle';
    const behaviorId = 'emulsify-menu';
    const toggleId = 'emulsify-menu-toggle';
    const listeners = new WeakMap();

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
     * Synchronizes the disclosure button and its panel.
     *
     * @param {Element} menu - The owning menu.
     * @param {Element} toggle - The button whose panel should change.
     * @param {boolean} expanded - Whether to show the panel.
     */
    function setExpanded(menu, toggle, expanded) {
      const panel = panelFor(menu, toggle);
      if (!panel) return;

      toggle.setAttribute('aria-expanded', String(expanded));
      panel.hidden = !expanded;
      if (!expanded) {
        // Reset descendant disclosures so they start closed when reopened.
        for (const child of togglesFor(menu)) {
          if (panel.contains(child)) {
            child.setAttribute('aria-expanded', 'false');
            const childPanel = panelFor(menu, child);
            if (childPanel) childPanel.hidden = true;
          }
        }
      }
    }

    /**
     * Prepares a callback for one level of disclosure.
     *
     * @param {Element} menu - The menu whose panel may need closing.
     * @param {string} type - The data-menu-toggle value to close.
     * @returns {Function} A callback that closes a matching button's panel.
     */
    function close(menu, type) {
      /**
       * Closes an available toggle at the requested level.
       *
       * @param {HTMLElement} toggle - A candidate disclosure button.
       */
      return (toggle) => {
        if (toggle.dataset.menuToggle === type && !toggle.hidden) {
          setExpanded(menu, toggle, false);
        }
      };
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

      menu.addEventListener(
        'click',
        /**
         * Handles native button activation even when it starts on an icon.
         *
         * @param {MouseEvent} event - A click that reached the menu.
         */
        (event) => {
          const toggle = event.target.closest?.(toggleSelector);
          if (
            !toggle ||
            toggle.hidden ||
            toggle.closest(menuSelector) !== menu
          ) {
            return;
          }
          setExpanded(
            menu,
            toggle,
            toggle.getAttribute('aria-expanded') !== 'true',
          );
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
               * @returns {boolean|undefined} Whether focus is on the toggle or within its panel.
               */
              (toggle) => {
                if (
                  toggle.hidden ||
                  toggle.getAttribute('aria-expanded') !== 'true'
                ) {
                  return false;
                }
                return (
                  toggle === event.target ||
                  panelFor(menu, toggle)?.contains(event.target)
                );
              },
            );
          if (!openToggle) return;

          event.preventDefault();
          // Leave ancestor handlers alone so one key closes one disclosure.
          event.stopPropagation();
          setExpanded(menu, openToggle, false);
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
          const toggles = togglesFor(menu);
          toggles.forEach(close(menu, 'submenu'));
          toggles.forEach(close(menu, 'root'));
        },
        options,
      );
    }

    /**
     * Finds the label that serves as the unenhanced alternative to a toggle.
     *
     * @param {Element} toggle - The enhanced disclosure button.
     * @returns {Element|null} The fallback label when the markup supplies one.
     */
    function fallbackLabelFor(toggle) {
      return toggle.parentElement.querySelector('.js-menu__fallback-label');
    }

    return {
      /**
       * Initializes each menu and each newly added toggle exactly once.
       *
       * @param {Document|DocumentFragment|Element} context - The Drupal attachment subtree.
       */
      attach(context) {
        menusIn(context).forEach(
          /**
           * Attaches shared listeners and processes unseen controls.
           *
           * @param {Element} menu - The affected menu.
           */
          (menu) => {
            once(behaviorId, [menu]).forEach(attachListeners);
            once(toggleId, togglesFor(menu)).forEach(
              /**
               * Activates a toggle after confirming it owns a panel.
               *
               * @param {HTMLElement} toggle - The newly processed button.
               */
              (toggle) => {
                if (!panelFor(menu, toggle)) return;
                // Leave the responsive root toggle to the overflow behavior.
                if (
                  toggle.dataset.menuToggle === 'root' &&
                  menu.hasAttribute('data-menu-collapse-on-overflow')
                ) {
                  return;
                }
                setExpanded(menu, toggle, false);
                toggle.hidden = false;
                const label = fallbackLabelFor(toggle);
                if (label) label.hidden = true;
              },
            );
          },
        );
      },

      /**
       * Restores the static menu when Drupal unloads its markup.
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
          (menu) => context.contains(menu),
        );
        once.remove(behaviorId, menus).forEach(
          /**
           * Removes delegated listeners and clears toggle initialization markers.
           *
           * @param {Element} menu - An enhanced menu being unloaded.
           */
          (menu) => {
            listeners.get(menu)?.abort();
            listeners.delete(menu);
            once.remove(toggleId, togglesFor(menu)).forEach(
              /**
               * Reveals the static content so a later attachment can start fresh.
               *
               * @param {HTMLElement} toggle - The enhanced toggle being unloaded.
               */
              (toggle) => {
                setExpanded(menu, toggle, true);
                toggle.hidden = true;
                const label = fallbackLabelFor(toggle);
                if (label) label.hidden = false;
              },
            );
          },
        );
      },
    };
  }
)();
