/**
 * @file Moves the same .js-header__menu between .js-header__nav-home and
 * .js-header__nav-drawer in a .js-header. Reads --header-menu-mode from
 * .js-header__bar and waits for data-offcanvas-ready on .js-header__drawer
 * before enabling the drawer and setting data-header-ready. Coordinates
 * .js-offcanvas__dialog and .js-offcanvas__trigger with the .js-main-nav
 * disclosure via its .js-menu__toggle and the emulsify:toggle and
 * emulsify:set-expanded events to preserve focus and ARIA state on layout
 * changes. Drupal.behaviors and once() give each header one observer pair and
 * an unload callback.
 */

Drupal.behaviors.emulsifyHeader =
  /**
   * Creates the behavior and shares observer cleanup across lifecycle calls.
   *
   * @returns {object} Drupal attachment and unload handlers for headers.
   */
  (() => {
    const selector = '.js-header';
    const behaviorId = 'emulsify-header';
    const cleanups = new WeakMap();

    /**
     * Collects headers affected by a Drupal lifecycle call.
     *
     * @param {Document|DocumentFragment|Element} context - Root of the changed region.
     * @returns {Element[]} Matching descendants and the root if it is a header.
     */
    function instancesIn(context) {
      const headers = [...context.querySelectorAll(selector)];
      if (context.matches?.(selector)) headers.unshift(context);
      return headers;
    }

    /**
     * Connects a header's responsive layout to its navigation and drawer.
     *
     * @param {HTMLElement} header - Instance containing the bar and navigation.
     */
    function enhance(header) {
      const bar = header.querySelector('.js-header__bar');
      const home = bar?.querySelector('.js-header__nav-home');
      const menu = home?.querySelector('.js-header__menu');
      const drawer = bar?.querySelector('.js-header__drawer');
      const target = drawer?.querySelector('.js-header__nav-drawer');
      const dialog = drawer?.querySelector('.js-offcanvas__dialog');
      const trigger = drawer?.querySelector('.js-offcanvas__trigger');
      // Move navigation only when the complete drawer can be enhanced.
      if (!menu || !target || !dialog || !trigger || !window.ResizeObserver)
        return;

      const primary = menu.querySelector('.js-main-nav');
      const toggle = primary?.querySelector(':scope > .js-menu__toggle');

      /**
       * Finds navigation controls that can receive restored focus.
       *
       * @param {Element} element - Candidate inside the navigation.
       * @returns {boolean} Whether the element is an eligible focus target.
       */
      const canFocus = (element) =>
        (element.localName === 'a' && element.hasAttribute('href')) ||
        (element.localName === 'button' && !element.disabled) ||
        element.getAttribute('tabindex') === '0';

      /**
       * Detects whether the control belongs to a hidden menu panel.
       *
       * @param {Element} element - Candidate whose ancestors may be hidden.
       * @returns {boolean} Whether the element or an ancestor is hidden.
       */
      function isHidden(element) {
        for (let current = element; current; current = current.parentElement) {
          if (current.hidden) return true;
        }
        return false;
      }

      /**
       * Keeps the root panel open behind the drawer's own disclosure button.
       */
      function openDrawerMenu() {
        if (!toggle.hidden) toggle.hidden = true;
        if (toggle.getAttribute('aria-expanded') !== 'true') {
          toggle.dispatchEvent(
            new CustomEvent('emulsify:set-expanded', {
              detail: { expanded: true },
            }),
          );
        }
      }

      /**
       * Keeps the drawer's root panel open when CTA attaches after Header.
       *
       * @param {CustomEvent} event - A notification from CTA.
       */
      function keepDrawerMenuOpen(event) {
        if (event.target === toggle && menu.parentElement === target) {
          openDrawerMenu();
        }
      }

      /**
       * Gives the drawer the live menu while preserving child disclosures.
       */
      function moveToDrawer() {
        if (primary && toggle) {
          // The dialog supplies its own Menu button. Keep child disclosures.
          Drupal.behaviors.emulsifyMainNav?.detach(primary, {}, 'unload');
          delete primary.dataset.menuCollapseOnOverflow;
          delete primary.dataset.menuMode;
          openDrawerMenu();
        }

        // Move the existing nodes to retain submenu state and handlers.
        target.append(menu);
        home.hidden = true;
        drawer.hidden = false;
      }

      /**
       * Restores inline navigation and its overflow disclosure.
       *
       * @param {boolean} [reactivate=true] - Whether to attach Main Navigation again.
       */
      function moveHome(reactivate = true) {
        if (dialog.open) dialog.close();
        home.append(menu);
        home.hidden = false;
        drawer.hidden = true;
        if (primary) {
          primary.dataset.menuCollapseOnOverflow = 'true';
          if (reactivate) Drupal.behaviors.emulsifyMainNav?.attach(primary);
        }
      }

      /**
       * Applies the bar's layout only when the destination can receive the menu.
       */
      function update() {
        const compact =
          getComputedStyle(bar)
            .getPropertyValue('--header-menu-mode')
            .trim() === 'compact';
        const inDrawer = menu.parentElement === target;
        const ready = drawer.dataset.offcanvasReady === 'true';
        drawer.toggleAttribute('inert', !ready);
        if (ready) header.dataset.headerReady = 'true';
        else delete header.dataset.headerReady;
        if ((compact && ready) === inDrawer) return;

        // Capture focus before moving or hiding the region that contains it.
        const focused = header.ownerDocument.activeElement;
        if (compact && ready) {
          moveToDrawer();
          if (menu.contains(focused)) trigger.focus();
        } else {
          const returnFocus = drawer.contains(focused);
          moveHome();
          if (returnFocus) {
            // Prefer the previous control if the inline disclosure leaves it visible.
            const replacement =
              menu.contains(focused) && !isHidden(focused)
                ? focused
                : [...menu.getElementsByTagName('*')].find(
                    /**
                     * Finds a fallback focus target available in the inline menu.
                     *
                     * @param {Element} element - Descendant being considered for focus restoration.
                     * @returns {boolean} Whether the candidate is focusable and visible.
                     */
                    (element) => canFocus(element) && !isHidden(element),
                  );
            replacement?.focus();
          }
        }
      }

      // Resize and Offcanvas readiness can change independently of each other.
      const resize = new ResizeObserver(update);
      resize.observe(header);
      const readiness = new MutationObserver(update);
      readiness.observe(drawer, { attributeFilter: ['data-offcanvas-ready'] });
      header.addEventListener('emulsify:toggle', keepDrawerMenuOpen);
      update();

      cleanups.set(
        header,
        /** Disconnects observers and restores the menu as its region is removed. */
        () => {
          resize.disconnect();
          readiness.disconnect();
          header.removeEventListener('emulsify:toggle', keepDrawerMenuOpen);
          // Skip reattaching Main Navigation while Drupal is unloading the header.
          if (menu.parentElement === target) moveHome(false);
          drawer.setAttribute('inert', '');
          delete header.dataset.headerReady;
        },
      );
    }

    return {
      /**
       * Attaches one observer pair per instance using the emulsify-header once() key.
       *
       * @param {Document|DocumentFragment|Element} context - Region Drupal is attaching.
       */
      attach(context) {
        once(behaviorId, instancesIn(context)).forEach(enhance);
      },
      /**
       * Releases observers and once() markers for unloaded headers.
       *
       * @param {Document|DocumentFragment|Element} context - Region Drupal is detaching.
       * @param {object} settings - Drupal settings supplied by the lifecycle hook.
       * @param {string} reason - Drupal lifecycle reason for detaching.
       */
      detach(context, settings, reason) {
        if (reason !== 'unload') return;
        once.remove(behaviorId, instancesIn(context)).forEach(
          /**
           * Removes the saved cleanup after restoring the header.
           *
           * @param {Element} header - Enhanced header in the region being removed.
           */
          (header) => {
            cleanups.get(header)?.();
            cleanups.delete(header);
          },
        );
      },
    };
  })();
