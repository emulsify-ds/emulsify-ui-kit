/**
 * @file Enhances .js-cta disclosure buttons with visible region state.
 *
 * Reads aria-controls and the data-cta-expanded, data-cta-collapse, and
 * data-cta-close-on-escape options. Native activation, beforematch, and
 * emulsify:set-expanded requests update hidden and aria-expanded, then emit
 * emulsify:toggle. Optional Escape handling closes and refocuses the trigger.
 * Drupal.behaviors.emulsifyCta uses the emulsify-cta-toggle once key. Unload
 * aborts listeners, restores the original markup, and releases the key.
 */

/** Registers the shared CTA disclosure behavior. */
(function registerCta() {
  const { Drupal, once } = window;
  if (!Drupal?.behaviors || !once) return;

  const selector = '.js-cta';
  const onceId = 'emulsify-cta-toggle';
  const cleanups = new WeakMap();

  /**
   * Selects toggles in a behavior context, including the context itself.
   *
   * @param {Document|Element|DocumentFragment} context - Behavior context.
   * @returns {Element[]} Matching toggle elements.
   */
  function togglesIn(context) {
    const toggles = [...context.querySelectorAll(selector)];
    if (context.matches?.(selector)) toggles.unshift(context);
    return toggles;
  }

  /**
   * Restores one attribute with its original value and presence.
   *
   * @param {Element} element - Element to restore.
   * @param {string} attribute - Attribute name.
   * @param {string|null} value - Original value, or null when absent.
   */
  function restoreAttribute(element, attribute, value) {
    if (value === null) element.removeAttribute(attribute);
    else element.setAttribute(attribute, value);
  }

  /**
   * Sets up one disclosure and saves its initial state.
   *
   * @param {HTMLButtonElement} toggle - Trigger for this disclosure.
   * @param {HTMLElement} region - Region named by the trigger's aria-controls.
   */
  function enhance(toggle, region) {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    const untilFound = toggle.dataset.ctaCollapse === 'until-found';
    const originalExpanded = toggle.getAttribute('aria-expanded');
    const originalToggleHidden = toggle.getAttribute('hidden');
    const originalRegionHidden = region.getAttribute('hidden');

    /**
     * Updates the region and reports its state synchronously.
     *
     * @param {boolean} expanded - Whether the region should be visible.
     * @param {boolean} [initial=false] - Signal that this toggle is ready.
     */
    function setExpanded(expanded, initial = false) {
      const aria = String(expanded);
      const changed = toggle.getAttribute('aria-expanded') !== aria;
      const hidden = expanded ? null : untilFound ? 'until-found' : '';
      if (region.getAttribute('hidden') !== hidden) {
        restoreAttribute(region, 'hidden', hidden);
      }
      if (changed) toggle.setAttribute('aria-expanded', aria);
      if (changed || initial) {
        toggle.dispatchEvent(
          new CustomEvent('emulsify:toggle', {
            bubbles: true,
            detail: { expanded, region },
          }),
        );
      }
    }

    /** Inverts the state on activation of the native button. */
    function handleClick() {
      setExpanded(toggle.getAttribute('aria-expanded') !== 'true');
    }

    /**
     * Applies an explicit state request for this button.
     *
     * @param {CustomEvent} event - Request with a boolean expanded value.
     */
    function handleRequest(event) {
      if (
        event.target === toggle &&
        typeof event.detail?.expanded === 'boolean'
      ) {
        setExpanded(event.detail.expanded);
      }
    }

    /**
     * Synchronizes this disclosure when the browser finds its region.
     *
     * @param {Event} event - Browser beforematch event.
     */
    function handleBeforeMatch(event) {
      if (event.target === region) setExpanded(true);
    }

    /**
     * Closes the disclosure on Escape and returns focus to its trigger.
     *
     * @param {KeyboardEvent} event - Key event from the toggle or region.
     */
    function handleEscape(event) {
      if (
        event.key !== 'Escape' ||
        event.defaultPrevented ||
        toggle.getAttribute('aria-expanded') !== 'true'
      ) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      setExpanded(false);
      toggle.focus();
    }

    /** Releases the listeners and restores this disclosure's server markup. */
    function cleanup() {
      controller.abort();
      restoreAttribute(toggle, 'aria-expanded', originalExpanded);
      restoreAttribute(toggle, 'hidden', originalToggleHidden);
      restoreAttribute(region, 'hidden', originalRegionHidden);
    }

    cleanups.set(toggle, cleanup);
    toggle.addEventListener('click', handleClick, options);
    toggle.addEventListener('emulsify:set-expanded', handleRequest, options);
    if (untilFound)
      region.addEventListener('beforematch', handleBeforeMatch, options);
    if (toggle.dataset.ctaCloseOnEscape === 'true') {
      toggle.addEventListener('keydown', handleEscape, options);
      region.addEventListener('keydown', handleEscape, options);
    }
    if (toggle.hidden) toggle.hidden = false;
    setExpanded(toggle.dataset.ctaExpanded === 'true', true);
  }

  Drupal.behaviors.emulsifyCta = {
    /**
     * Enhances rendered buttons with a region in the same document.
     *
     * @param {Document|Element|DocumentFragment} [context=document] - Root to enhance.
     */
    attach(context = document) {
      for (const toggle of togglesIn(context)) {
        if (toggle.tagName !== 'BUTTON') continue;
        const region = toggle.ownerDocument.getElementById(
          toggle.getAttribute('aria-controls') ?? '',
        );
        if (region && once(onceId, [toggle]).length) enhance(toggle, region);
      }
    },

    /**
     * Returns toggles to their initial state on unload.
     *
     * @param {Document|Element|DocumentFragment} [context=document] - Root to detach.
     * @param {object} settings - Drupal settings.
     * @param {string} trigger - Reason for detachment.
     */
    detach(context = document, settings, trigger) {
      if (trigger !== 'unload') return;
      for (const toggle of once.remove(onceId, togglesIn(context))) {
        cleanups.get(toggle)?.();
        cleanups.delete(toggle);
      }
    },
  };
})();
