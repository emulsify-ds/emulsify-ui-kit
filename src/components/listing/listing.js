/**
 * @file Keeps the .js-listing__filters panel available in wide listings.
 *
 * The .js-listing root observes the CSS container breakpoint and reports
 * data-listing-filters-mode. The .js-listing__filters-toggle uses CTA for
 * keyboard activation, aria-expanded, and panel visibility. Listing moves
 * focus if a resize hides the focused control. Drupal.behaviors.emulsifyListing
 * uses the emulsify-listing once key and restores the fallback on unload.
 */

/** Registers the responsive Listing disclosure behavior. */
(function registerListing() {
  const { Drupal, once } = window;
  if (!Drupal?.behaviors || !once) return;

  const selector = '.js-listing';
  const behaviorId = 'emulsify-listing';
  const ctaId = 'emulsify-cta-toggle';
  const cleanups = new WeakMap();

  /**
   * Finds component roots within a lifecycle update.
   * @param {Document|DocumentFragment|Element} context - Root of the update.
   * @returns {Element[]|NodeListOf<Element>} Matching roots in the context.
   */
  function rootsIn(context) {
    const descendants = context.querySelectorAll(selector);
    return context.matches?.(selector)
      ? [context, ...descendants]
      : descendants;
  }

  /**
   * Requests a state change from the shared CTA disclosure.
   * @param {HTMLButtonElement} toggle - The disclosure button.
   * @param {boolean} expanded - Whether to show the filters.
   */
  function requestExpanded(toggle, expanded) {
    toggle.dispatchEvent(
      new CustomEvent('emulsify:set-expanded', { detail: { expanded } }),
    );
  }

  /**
   * Coordinates a Listing's own CTA disclosure with its layout.
   * @param {HTMLElement} root - A Listing component root.
   */
  function enhance(root) {
    const { ownerDocument } = root;
    const toggle = [
      ...root.querySelectorAll('.js-listing__filters-toggle'),
    ].find(
      /**
       * Leaves filters in nested Listing instances to those instances.
       * @param {Element} candidate - A filter disclosure button.
       * @returns {boolean} Whether the button belongs to this Listing.
       */
      (candidate) => candidate.closest(selector) === root,
    );
    if (!toggle) return;
    const panel = ownerDocument.getElementById(
      toggle.getAttribute('aria-controls'),
    );
    if (
      !panel?.matches('.js-listing__filters') ||
      panel.closest(selector) !== root
    )
      return;

    const controller = new AbortController();
    let mode;

    /** Opens and preserves the filter panel while it is a permanent region. */
    function showWideFilters() {
      if (panel.hidden) requestExpanded(toggle, true);
      if (ownerDocument.activeElement === toggle) {
        panel.focus({ preventScroll: true });
      }
      toggle.hidden = true;
    }

    /** Synchronizes the button and region when the CSS breakpoint changes. */
    function updateMode() {
      if (!once.filter(ctaId, [toggle]).length) return;
      const wide =
        !observer ||
        window
          .getComputedStyle(panel)
          .getPropertyValue('--local-listing-filters-wide')
          .trim() !== '0';
      const nextMode = wide ? 'wide' : 'compact';
      if (mode === nextMode) return;

      mode = nextMode;
      root.dataset.listingFiltersMode = mode;
      if (wide) {
        showWideFilters();
        return;
      }

      toggle.hidden = false;
      if (panel.contains(ownerDocument.activeElement)) {
        toggle.focus({ preventScroll: true });
      }
      requestExpanded(toggle, false);
    }

    /**
     * Reacts to CTA setup and keeps the wide layout open.
     * @param {CustomEvent} event - State notification from CTA.
     */
    function handleToggle(event) {
      if (event.detail?.region !== panel) return;
      if (mode === 'wide') showWideFilters();
      else if (!mode) updateMode();
    }

    const observer = window.ResizeObserver
      ? new window.ResizeObserver(updateMode)
      : null;
    toggle.addEventListener('emulsify:toggle', handleToggle, {
      signal: controller.signal,
    });
    observer?.observe(root);
    updateMode();

    /** Releases the observer and restores the visible server fallback. */
    function cleanup() {
      controller.abort();
      observer?.disconnect();
      delete root.dataset.listingFiltersMode;
      if (once.filter(ctaId, [toggle]).length && panel.hidden) {
        requestExpanded(toggle, true);
      }
      toggle.hidden = true;
    }

    cleanups.set(root, cleanup);
  }

  Drupal.behaviors.emulsifyListing = {
    /**
     * Observes once per rendered Listing with a filter disclosure.
     * @param {Document|DocumentFragment|Element} [context=document] - Root of the attachment.
     */
    attach(context = document) {
      for (const root of once(behaviorId, rootsIn(context))) enhance(root);
    },

    /**
     * Resets the disclosure when Drupal unloads its component.
     * @param {Document|DocumentFragment|Element} [context=document] - Root of the update.
     * @param {object} settings - Settings supplied by Drupal.
     * @param {string} trigger - Reason for the detach call.
     */
    detach(context = document, settings, trigger) {
      if (trigger !== 'unload') return;
      for (const root of once.remove(behaviorId, rootsIn(context))) {
        cleanups.get(root)?.();
        cleanups.delete(root);
      }
    },
  };
})();
