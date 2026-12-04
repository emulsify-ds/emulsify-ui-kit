/**
 * @file Enhances .js-search disclosures with a .js-search__toggle and the
 * matching .js-search__panel. Uses aria-controls to verify the relationship
 * and aria-expanded to expose the open state. Opening focuses
 * .js-search__input or a native field in a supplied form. Escape closes the
 * panel and returns focus to the toggle. Drupal.behaviors.emulsifySearch and
 * once() scope listeners and unload cleanup to each search instance.
 */

Drupal.behaviors.emulsifySearch =
  /**
   * Creates the behavior and shares search cleanup across appends and removals.
   *
   * @returns {object} Drupal attachment and unload handlers for Search.
   */
  (() => {
    const selector = '.js-search';
    const behaviorId = 'emulsify-search';
    const cleanups = new WeakMap();

    /**
     * Finds search instances affected by attachment or unload.
     *
     * @param {Document|DocumentFragment|Element} context - Root of the changed page region.
     * @returns {Element[]} Search roots in the context, including the root when it matches.
     */
    const searchesIn = (context) => [
      ...(context.matches?.(selector) ? [context] : []),
      ...context.querySelectorAll(selector),
    ];

    /**
     * Adds the disclosure while preserving the inline form as a fallback.
     *
     * @param {HTMLElement} search - Root containing the panel and its toggle.
     */
    function enhance(search) {
      const toggle = search.querySelector(':scope > .js-search__toggle');
      const panel = search.querySelector(':scope > .js-search__panel');
      // Enhance only a control with a valid relationship to its own panel.
      if (
        !toggle ||
        !panel ||
        toggle.getAttribute('aria-controls') !== panel.id
      ) {
        return;
      }

      /**
       * Updates visibility and the toggle state together.
       *
       * @param {boolean} open - Whether the panel should be available to users.
       */
      function setOpen(open) {
        toggle.setAttribute('aria-expanded', String(open));
        panel.hidden = !open;
      }

      const controller = new AbortController();
      const { signal } = controller;
      // Reveal the control only once the default inline form can be toggled.
      setOpen(false);
      toggle.hidden = false;

      toggle.addEventListener(
        'click',
        /** Toggles the panel and focuses the form field when it opens. */
        () => {
          const open = panel.hidden;
          setOpen(open);
          if (open) {
            const input = panel.querySelector('.js-search__input');

            /**
             * Finds a native search field when the supplied form uses its own markup.
             *
             * @returns {HTMLInputElement|undefined} First search or text field in the panel.
             */
            const fallback = () =>
              [...panel.getElementsByTagName('*')].find(
                /**
                 * Recognizes inputs eligible to receive focus on open.
                 *
                 * @param {Element} element - Descendant being considered as a fallback.
                 * @returns {boolean} Whether the element is a search or text input.
                 */
                (element) =>
                  element.localName === 'input' &&
                  ['search', 'text'].includes(element.getAttribute('type')),
              );
            (input ?? fallback())?.focus();
          }
        },
        { signal },
      );

      search.addEventListener(
        'keydown',
        /**
         * Handles Escape from the open panel or its toggle in one listener.
         *
         * @param {KeyboardEvent} event - Keyboard event bubbling within the search.
         */
        (event) => {
          if (event.key !== 'Escape' || panel.hidden) return;
          // Consume Escape here before an enclosing disclosure can also close.
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
          toggle.focus();
        },
        { signal },
      );

      cleanups.set(
        search,
        /** Removes both listeners and restores the inline form for reattachment. */
        () => {
          controller.abort();
          toggle.hidden = true;
          setOpen(true);
        },
      );
    }

    return {
      /**
       * Shares initialization across Drupal attachments with the emulsify-search once() key.
       *
       * @param {Document|DocumentFragment|Element} context - Region whose searches need enhancement.
       */
      attach(context) {
        once(behaviorId, searchesIn(context)).forEach(enhance);
      },

      /**
       * Resets enhanced searches on unload and releases their once() markers.
       *
       * @param {Document|DocumentFragment|Element} context - Region Drupal is detaching.
       * @param {object} settings - Drupal settings supplied by the lifecycle hook.
       * @param {string} trigger - Drupal lifecycle reason for detaching.
       */
      detach(context, settings, trigger) {
        if (trigger !== 'unload') return;

        once.remove(behaviorId, searchesIn(context)).forEach(
          /**
           * Releases the instance's saved cleanup after restoring the inline form.
           *
           * @param {Element} search - Enhanced search within the removed region.
           */
          (search) => {
            cleanups.get(search)?.();
            cleanups.delete(search);
          },
        );
      },
    };
  })();
