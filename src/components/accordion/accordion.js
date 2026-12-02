/**
 * @file Enhances static Accordion headings with native button activation.
 *
 * In each .js-accordion__item with a valid panel, attachment swaps the visible
 * .js-accordion__static-heading for the heading containing .js-accordion__toggle.
 * The toggle uses aria-controls to find its panel and aria-expanded to expose
 * state. beforematch opens a panel revealed by the browser. .js-accordion__bulk
 * reads data-accordion-bulk to choose an action and remains focusable when
 * aria-disabled. Drupal.behaviors.emulsifyAccordion uses once() to keep listeners
 * unique and enhance items added after AJAX. Unload restores the original markup.
 */

Drupal.behaviors.emulsifyAccordion = (
  /**
   * Creates the accordion behavior with shared selectors and handlers.
   *
   * @returns {object} The behavior Drupal calls for each attachment context.
   */
  () => {
    const rootSelector = '.js-accordion';
    const itemSelector = '.js-accordion__item';
    const toggleSelector = '.js-accordion__toggle';
    const bulkSelector = '.js-accordion__bulk';
    const rootCleanups = new WeakMap();
    const toggleCleanups = new WeakMap();

    /**
     * Searches an attachment context that can itself be a matching element.
     *
     * @param {Document|DocumentFragment|Element} context - The subtree to search.
     * @param {string} selector - The behavior hook to match.
     * @returns {Element[]} The matching context and descendants.
     */
    const within = (context, selector) => [
      ...(context.matches?.(selector) ? [context] : []),
      ...context.querySelectorAll(selector),
    ];

    /**
     * Finds controls owned by one accordion while leaving nested instances alone.
     *
     * @param {Element} root - The accordion instance.
     * @param {string} selector - The control hook to match.
     * @returns {Element[]} The controls belonging to the instance.
     */
    const owned = (root, selector) =>
      [...root.querySelectorAll(selector)].filter(
        /**
         * Checks the closest root to isolate nested accordions.
         *
         * @param {Element} element - A candidate control.
         * @returns {boolean} Whether this root owns the control.
         */
        (element) => element.closest(rootSelector) === root,
      );

    /**
     * Resolves a toggle's target within its own item.
     *
     * @param {Element} toggle - The button supplying the target ID.
     * @returns {HTMLElement|null} The controlled panel when the pair is valid.
     */
    function panelFor(toggle) {
      const item = toggle.closest(itemSelector);
      const panel = toggle.ownerDocument.getElementById(
        toggle.getAttribute('aria-controls'),
      );
      if (item && panel?.closest(itemSelector) === item) {
        return panel;
      }
      return null;
    }

    /**
     * Keeps panel visibility and the toggle's announced state in sync.
     *
     * @param {Element} toggle - The button controlling the panel.
     * @param {boolean} expanded - Whether the panel should be visible.
     */
    function setExpanded(toggle, expanded) {
      const panel = panelFor(toggle);
      if (panel) {
        panel.hidden = expanded ? false : 'until-found';
        toggle.setAttribute('aria-expanded', String(expanded));
      }
    }

    /**
     * Saves the server-rendered attributes that enhancement changes.
     *
     * @param {Element} element - The element whose attributes will change.
     * @param {string[]} names - Attributes to restore on unload.
     * @returns {Function} Restores the saved attribute values and presence.
     */
    function preserveAttributes(element, names) {
      const attributes = names.map(
        /**
         * Records the attribute's value before any mutation.
         *
         * @param {string} name - The attribute to save.
         * @returns {Array<string|null>} The name and value of the attribute.
         */
        (name) => [name, element.getAttribute(name)],
      );
      /**
       * Restores the original values, including omitted attributes.
       */
      return () => {
        for (const [name, value] of attributes) {
          if (value === null) element.removeAttribute(name);
          else element.setAttribute(name, value);
        }
      };
    }

    /**
     * Updates bulk controls to reflect the state of all available toggles.
     *
     * @param {Element} root - The accordion with the affected controls.
     */
    function updateControls(root) {
      const toggles = owned(root, toggleSelector).filter(
        /**
         * Excludes inactive controls from the bulk state calculation.
         *
         * @param {HTMLElement} toggle - A toggle owned by this accordion.
         * @returns {boolean} Whether it participates in bulk actions.
         */
        (toggle) => !toggle.hidden,
      );
      const controls = owned(root, '.js-accordion__controls')[0];
      if (controls) controls.hidden = !toggles.length;
      // Keep these buttons focusable while announcing actions that are redundant.
      owned(root, bulkSelector).forEach(
        /**
         * Disables an action when all available panels already match its intent.
         *
         * @param {HTMLElement} button - The bulk action button to update.
         */
        (button) => {
          const expanded = button.dataset.accordionBulk === 'expand';
          button.setAttribute(
            'aria-disabled',
            String(
              toggles.every(
                /**
                 * Checks whether the action would leave this panel unchanged.
                 *
                 * @param {Element} toggle - A toggle included in the bulk action.
                 * @returns {boolean} Whether the current state matches the action.
                 */
                (toggle) =>
                  (toggle.getAttribute('aria-expanded') === 'true') ===
                  expanded,
              ),
            ),
          );
        },
      );
    }

    /**
     * Delegates pointer and keyboard-generated clicks to owned controls.
     *
     * @param {MouseEvent} event - A click that reached the accordion root.
     */
    function handleClick(event) {
      const root = event.currentTarget;
      const button = event.target.closest?.(
        `${toggleSelector}, ${bulkSelector}`,
      );
      if (!button || button.closest(rootSelector) !== root || button.hidden)
        return;
      // aria-disabled signals unavailability while remaining in the tab order.
      if (button.getAttribute('aria-disabled') === 'true') return;

      if (button.matches(toggleSelector)) {
        setExpanded(button, button.getAttribute('aria-expanded') !== 'true');
      } else {
        const expanded = button.dataset.accordionBulk === 'expand';
        owned(root, toggleSelector)
          .filter(
            /**
             * Limits changes to controls that were enhanced.
             *
             * @param {HTMLElement} toggle - A candidate for the bulk action.
             * @returns {boolean} Whether the control is available.
             */
            (toggle) => !toggle.hidden,
          )
          .forEach(
            /**
             * Applies the same action to each available panel.
             *
             * @param {Element} toggle - The control for the affected panel.
             * @returns {void}
             */
            (toggle) => setExpanded(toggle, expanded),
          );
      }
      updateControls(root);
    }

    /**
     * Updates the disclosure and bulk buttons when the browser finds a panel.
     *
     * @param {Event} event - A beforematch event from the panel being revealed.
     */
    function handleBeforeMatch(event) {
      const root = event.currentTarget;
      const panel = event.target;
      const toggle = panel
        .closest?.(itemSelector)
        ?.querySelector(toggleSelector);
      if (
        !toggle ||
        toggle.hidden ||
        toggle.closest(rootSelector) !== root ||
        panelFor(toggle) !== panel
      ) {
        return;
      }

      setExpanded(toggle, true);
      updateControls(root);
    }

    /**
     * Reveals the item and any ancestor items containing a fragment target.
     *
     * @param {Document} doc - The document whose URL and panels are used.
     */
    function openFragment(doc) {
      const hash = doc.defaultView.location.hash.slice(1);
      let id = hash;
      try {
        id = decodeURIComponent(hash);
      } catch {
        // An invalid escape should not interrupt behavior attachment.
      }
      const target = id ? doc.getElementById(id) : null;
      let item = target?.closest(itemSelector);
      let opened = false;
      // Nested targets become reachable only after every ancestor panel opens.
      while (item) {
        const toggle = item.querySelector(toggleSelector);
        if (toggle?.closest(itemSelector) === item && !toggle.hidden) {
          opened ||= toggle.getAttribute('aria-expanded') !== 'true';
          setExpanded(toggle, true);
          updateControls(toggle.closest(rootSelector));
        }
        item = item.parentElement?.closest(itemSelector);
      }
      // The browser may have tried to scroll before the panels were visible.
      if (opened) target.scrollIntoView?.();
    }

    return {
      /**
       * Enhances complete accordion instances and new toggles inserted into them.
       *
       * @param {Document|DocumentFragment|Element} context - The Drupal attachment subtree.
       */
      attach(context) {
        const doc = context.ownerDocument ?? context;
        const roots = new Set(within(context, rootSelector));
        const parent = context.closest?.(rootSelector);
        if (parent) roots.add(parent);
        if (!roots.size) return;

        // A single document listener can reveal fragments in any instance.
        once('emulsify-accordion-fragment', [doc.documentElement]).forEach(
          /**
           * Registers the fragment listener on the first attachment only.
           */
          () => {
            doc.defaultView.addEventListener(
              'hashchange',
              /**
               * Reveals a newly linked panel after the fragment changes.
               *
               * @returns {void}
               */
              () => openFragment(doc),
            );
          },
        );
        let enhanced = false;
        roots.forEach(
          /**
           * Enhances one root while preserving the state of existing items.
           *
           * @param {Element} root - The affected accordion instance.
           */
          (root) => {
            once('emulsify-accordion', [root]).forEach(
              /**
               * Installs a delegated listener that also covers future controls.
               *
               * @param {Element} accordion - The newly processed root.
               */
              (accordion) => {
                const controls = owned(accordion, '.js-accordion__controls')[0];
                const restorers = owned(accordion, bulkSelector).map(
                  /**
                   * Records the server-rendered state of each bulk action.
                   *
                   * @param {Element} button - A bulk button owned by this root.
                   * @returns {Function} Restores the button's availability.
                   */
                  (button) => preserveAttributes(button, ['aria-disabled']),
                );
                if (controls) {
                  restorers.push(preserveAttributes(controls, ['hidden']));
                }
                accordion.addEventListener('click', handleClick);
                accordion.addEventListener('beforematch', handleBeforeMatch);
                rootCleanups.set(
                  accordion,
                  /**
                   * Releases both delegates and restores the bulk controls.
                   */
                  () => {
                    accordion.removeEventListener('click', handleClick);
                    accordion.removeEventListener(
                      'beforematch',
                      handleBeforeMatch,
                    );
                    for (const restore of restorers) restore();
                  },
                );
              },
            );
            const toggles = owned(root, toggleSelector).filter(panelFor);
            // The per-toggle key allows new items without collapsing open ones.
            once('emulsify-accordion-toggle', toggles).forEach(
              /**
               * Exchanges the static heading for its interactive counterpart.
               *
               * @param {HTMLElement} toggle - The newly processed button.
               */
              (toggle) => {
                const heading = toggle.parentElement;
                const previous = heading.previousElementSibling;
                const fallback = previous?.matches(
                  '.js-accordion__static-heading',
                )
                  ? previous
                  : null;
                const restorers = [
                  preserveAttributes(toggle, ['aria-expanded', 'hidden']),
                  preserveAttributes(heading, ['hidden']),
                  preserveAttributes(panelFor(toggle), ['hidden']),
                ];
                if (fallback)
                  restorers.push(preserveAttributes(fallback, ['hidden']));
                toggleCleanups.set(
                  toggle,
                  /**
                   * Restores the static heading and panel on unload.
                   */
                  () => {
                    for (const restore of restorers) restore();
                  },
                );
                enhanced = true;
                toggle.hidden = false;
                heading.hidden = false;
                if (fallback) fallback.hidden = true;
                setExpanded(toggle, false);
              },
            );
            updateControls(root);
          },
        );
        if (enhanced) openFragment(doc);
      },

      /**
       * Restores static markup and listeners for accordions or items being removed.
       *
       * @param {Document|DocumentFragment|Element} context - The subtree being detached.
       * @param {object} settings - The Drupal settings supplied with detach.
       * @param {string} trigger - The Drupal lifecycle reason for detachment.
       */
      detach(context, settings, trigger) {
        if (trigger !== 'unload') return;

        once
          .remove('emulsify-accordion-toggle', within(context, toggleSelector))
          .forEach(
            /**
             * Restores one disclosure's server-rendered markup.
             *
             * @param {Element} toggle - The toggle within the subtree.
             */
            (toggle) => {
              toggleCleanups.get(toggle)?.();
              toggleCleanups.delete(toggle);
            },
          );
        once
          .remove('emulsify-accordion', within(context, rootSelector))
          .forEach(
            /**
             * Removes delegated handlers and restores the detached root's controls.
             *
             * @param {Element} root - The root within the subtree.
             */
            (root) => {
              rootCleanups.get(root)?.();
              rootCleanups.delete(root);
            },
          );
        const parent = context.closest?.(rootSelector);
        if (parent && rootCleanups.has(parent)) updateControls(parent);
      },
    };
  }
)();
