/**
 * @file Enhances overflowing .js-table__scroll wrappers as named landmarks.
 * Drupal.behaviors initializes each wrapper with the emulsify-table once key.
 * It uses data-table-scroll-label for the accessible name and makes the wrapper
 * focusable for native keyboard scrolling while .js-table__table overflows.
 * Unloading the attachment context releases the resize observers.
 */

Drupal.behaviors.emulsifyTable = (
  /**
   * Create a table behavior that owns the resize observer for each wrapper.
   *
   * @returns {object} Drupal hooks for observing and releasing scroll wrappers.
   */
  () => {
    const selector = '.js-table__scroll';
    const behaviorId = 'emulsify-table';
    const observers = new WeakMap();

    /**
     * Locate scroll wrappers in the current Drupal lifecycle context.
     *
     * @param {Document|DocumentFragment|Element} context - Scope of the Drupal attach or detach pass.
     * @returns {HTMLElement[]} Scroll wrappers inside or at the context root.
     */
    function regionsIn(context) {
      const regions = [...context.querySelectorAll(selector)];
      // The wrapper itself can be the root of an AJAX update.
      if (context.matches?.(selector)) regions.unshift(context);
      return regions;
    }

    /**
     * Update the wrapper's landmark and focusability based on horizontal overflow.
     *
     * @param {HTMLElement} region - Scroll wrapper around the table.
     */
    function updateRegion(region) {
      if (region.scrollWidth > region.clientWidth) {
        region.setAttribute('tabindex', '0');
        region.setAttribute('role', 'region');
        region.setAttribute('aria-label', region.dataset.tableScrollLabel);
      } else {
        // Remove the extra tab stop and landmark when the whole table fits.
        region.removeAttribute('tabindex');
        region.removeAttribute('role');
        region.removeAttribute('aria-label');
      }
    }

    return {
      /**
       * Track layout changes on newly attached tables.
       *
       * @param {Document|DocumentFragment|Element} context - Markup being enhanced.
       */
      attach(context) {
        once(behaviorId, regionsIn(context)).forEach(
          /**
           * Watch an individual wrapper and its table for changes in size.
           *
           * @param {HTMLElement} region - Newly enhanced scroll wrapper.
           */
          (region) => {
            const observer = new ResizeObserver(
              /**
               * Recheck whether the region needs a keyboard scroll target.
               *
               * @returns {void}
               */
              () => updateRegion(region),
            );
            observers.set(region, observer);
            // Either the available width or the table content can cause overflow.
            observer.observe(region);
            const table = region.querySelector('.js-table__table');
            if (table) observer.observe(table);
            updateRegion(region);
          },
        );
      },

      /**
       * Release the observers when Drupal unloads their markup.
       *
       * @param {Document|DocumentFragment|Element} context - Markup being detached.
       * @param {object} settings - Settings passed to the Drupal lifecycle hook.
       * @param {string} trigger - Detach reason supplied by Drupal.
       */
      detach(context, settings, trigger) {
        if (trigger !== 'unload') return;

        once.remove(behaviorId, regionsIn(context)).forEach(
          /**
           * Release the saved observer so the wrapper can attach again if reinserted.
           *
           * @param {HTMLElement} region - Previously enhanced scroll wrapper.
           */
          (region) => {
            observers.get(region)?.disconnect();
            observers.delete(region);
          },
        );
      },
    };
  }
)();
