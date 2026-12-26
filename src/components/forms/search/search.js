/**
 * @file Focuses the field when CTA opens a .js-search disclosure.
 *
 * The project owns the request. Dispatch emulsify:set-busy on the CTA
 * submit button when work starts and ends, independently of disclosure.
 *
 * A bubbling emulsify:toggle from .js-search__toggle identifies the
 * .js-search__panel containing .js-search__input. CTA manages the disclosure
 * state and returns focus on Escape. The data-search-ready marker reflects
 * the disclosure's attachment. Drupal.behaviors.emulsifySearch listens
 * once per root with emulsify-search and removes the listener on unload.
 */

Drupal.behaviors.emulsifySearch =
  /**
   * Creates the Search focus behavior.
   *
   * @returns {object} Drupal attachment and unload handlers for Search.
   */
  (() => {
    const selector = '.js-search';
    const behaviorId = 'emulsify-search';
    const exits = new WeakMap();

    /**
     * Finds search instances, including an attachment context that is a root.
     *
     * @param {Document|DocumentFragment|Element} context - The changed subtree.
     * @returns {Element[]} Search roots in the context.
     */
    const searchesIn = (context) => [
      ...(context.matches?.(selector) ? [context] : []),
      ...context.querySelectorAll(selector),
    ];

    /**
     * Marks the disclosure ready and focuses its field on open.
     *
     * @param {CustomEvent} event - CTA's disclosure state notification.
     */
    function onToggle(event) {
      const search = event.currentTarget;
      const panel = event.detail?.region;
      if (
        !panel ||
        event.target !== search.querySelector(':scope > .js-search__toggle') ||
        panel !== search.querySelector(':scope > .js-search__panel')
      ) {
        return;
      }
      // A display transition can keep the form rendered after CTA closes it.
      // The initial hidden state has no exit to protect.
      exits.delete(panel);
      if (search.dataset.searchReady) panel.inert = !event.detail.expanded;
      search.dataset.searchReady = 'true';
      // In browsers that drop display immediately, the skin holds the
      // hidden form open only while it is inert and fading.
      if (
        panel.inert &&
        panel.getAnimations &&
        !CSS.supports('overlay: auto')
      ) {
        const fade = panel.getAnimations().find(
          /**
           * Select the panel fade without waiting for nested controls.
           * @param {Animation} effect - A running panel effect.
           * @returns {boolean} Whether this is the opacity transition.
           */
          (effect) => effect.transitionProperty === 'opacity',
        );
        /** Ignore a previous fade after opening, closing again or unloading. */
        function finish() {
          if (exits.get(panel) !== fade) return;
          exits.delete(panel);
          panel.inert = false;
        }
        if (fade) {
          exits.set(panel, fade);
          fade.finished.then(finish, finish);
        } else panel.inert = false;
      }
      if (!event.detail.expanded) return;
      const input =
        panel.querySelector('.js-search__input') ??
        [...panel.getElementsByTagName('input')].find(
          /**
           * Finds a search or text input in a caller-supplied form.
           *
           * @param {HTMLInputElement} field - A field in the supplied form.
           * @returns {boolean} Whether the field can receive the query.
           */
          (field) => ['search', 'text'].includes(field.getAttribute('type')),
        );
      input?.focus();
    }

    return {
      /**
       * Listens for disclosure changes once per Search root.
       *
       * @param {Document|DocumentFragment|Element} context - Region being enhanced.
       */
      attach(context) {
        for (const search of once(behaviorId, searchesIn(context))) {
          const toggle = search.querySelector(':scope > .js-search__toggle');
          if (toggle && !toggle.hidden) search.dataset.searchReady = 'true';
          search.addEventListener('emulsify:toggle', onToggle);
        }
      },

      /**
       * Releases the listener for Search roots removed from the page.
       *
       * @param {Document|DocumentFragment|Element} context - Region being detached.
       * @param {object} settings - Drupal settings supplied by the lifecycle hook.
       * @param {string} trigger - Drupal lifecycle reason for detaching.
       */
      detach(context, settings, trigger) {
        if (trigger !== 'unload') return;
        for (const search of once.remove(behaviorId, searchesIn(context))) {
          search.removeEventListener('emulsify:toggle', onToggle);
          const panel = search.querySelector(':scope > .js-search__panel');
          exits.delete(panel);
          if (panel?.inert) panel.inert = false;
          delete search.dataset.searchReady;
        }
      },
    };
  })();
