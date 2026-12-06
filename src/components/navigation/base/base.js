/**
 * @file Coordinates CTA disclosures in .js-menu navigation.
 *
 * The .js-menu__toggle hooks identify disclosures owned by this menu.
 * Escape closes the nearest open disclosure and returns focus to its button.
 * Leaving the menu clears open panels, and closing a branch resets its
 * descendants through emulsify:set-expanded. The emulsify:toggle event keeps
 * .js-menu__fallback-label in sync when CTA attaches. Drupal.behaviors.emulsifyMenu
 * uses the emulsify-menu once key and restores fallback labels on unload.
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
     * Requests that CTA close a disclosure.
     *
     * @param {HTMLElement} toggle - The disclosure button.
     */
    function close(toggle) {
      toggle.dispatchEvent(
        new CustomEvent('emulsify:set-expanded', {
          detail: { expanded: false },
        }),
      );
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
     * Delegates menu events through one controller for unload cleanup.
     *
     * @param {Element} menu - The menu that owns these listeners.
     */
    function attachListeners(menu) {
      const controller = new AbortController();
      listeners.set(menu, controller);
      const options = { signal: controller.signal };

      // CTA may attach either before or after this behavior.
      for (const toggle of togglesFor(menu)) {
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
            toggle.closest(menuSelector) !== menu ||
            toggle.hidden
          ) {
            return;
          }
          const label = fallbackLabelFor(toggle);
          if (label) label.hidden = true;
          const { expanded, region } = event.detail;
          if (!expanded) {
            for (const child of togglesFor(menu).reverse()) {
              if (region.contains(child)) close(child);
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
          close(openToggle);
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
          for (const toggle of togglesFor(menu).reverse()) {
            if (!toggle.hidden) close(toggle);
          }
        },
        options,
      );
    }

    return {
      /**
       * Adds delegated listeners once per menu.
       *
       * @param {Document|DocumentFragment|Element} context - The Drupal attachment subtree.
       */
      attach(context) {
        once(behaviorId, [...menusIn(context)]).forEach(attachListeners);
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
          (menu) => context.contains(menu),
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
