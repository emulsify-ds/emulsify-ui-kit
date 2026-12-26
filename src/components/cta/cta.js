/**
 * @file Enhances .js-cta disclosures and server-busy .js-cta__button actions.
 *
 * emulsify-cta-requests listens for emulsify:set-busy on the document.
 * The emulsify-cta-busy key attaches only to requested buttons to update
 * data-cta-busy and aria-disabled, block clicks, Enter and Space without
 * moving focus, announce data-cta-busy-label and emit emulsify:busy.
 * data-cta-enable-on-attach and data-cta-previous-disabled preserve authored
 * disabled states for server-rendered busy buttons.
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

  const busyId = 'emulsify-cta-busy';
  const requestsId = 'emulsify-cta-requests';
  const actions = new WeakMap();
  const onceId = 'emulsify-cta-toggle';
  const cleanups = new WeakMap();

  /**
   * Selects buttons in a behavior context, including the context itself.
   *
   * @param {Document|Element|DocumentFragment} context - Behavior context.
   * @param {string} selector - Static CTA hook.
   * @returns {Element[]} Matching CTA buttons.
   */
  function buttonsIn(context, selector) {
    const buttons = [...context.querySelectorAll(selector)];
    if (context.matches?.(selector)) buttons.unshift(context);
    return buttons;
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
   * Keeps an action focusable while its owner waits for work to finish.
   *
   * @param {HTMLButtonElement} button - Native CTA button.
   */
  function attachBusy(button) {
    const controller = new AbortController();
    const { signal } = controller;
    const initial = button.hasAttribute('data-cta-busy');
    const enableOnAttach = button.hasAttribute('data-cta-enable-on-attach');
    let disabled;
    let status;
    let announcement;

    /** Publishes the localized message after the live region is registered. */
    function announce() {
      status.textContent = button.dataset.ctaBusyLabel;
    }

    /** Removes the pending or published status without announcing completion. */
    function clearStatus() {
      clearTimeout(announcement);
      status?.remove();
      status = null;
    }

    /**
     * Applies an idempotent request and notifies listeners after the change.
     *
     * @param {boolean} busy - Whether to block another activation.
     * @param {boolean} [hydrate=false] - Adopt the state rendered by Twig.
     */
    function setBusy(busy, hydrate = false) {
      if (busy === Boolean(status)) return;
      if (busy) {
        disabled = hydrate
          ? button.getAttribute('data-cta-previous-disabled')
          : button.getAttribute('aria-disabled');
        button.setAttribute('aria-disabled', 'true');
        button.setAttribute('data-cta-busy', 'true');
        status = button.ownerDocument.createElement('span');
        status.className = 'visually-hidden';
        status.setAttribute('role', 'status');
        status.setAttribute('aria-live', 'polite');
        // Keep adjacent disclosure triggers and panels together.
        button.parentNode.append(status);
        announcement = setTimeout(announce, 50);
      } else {
        clearStatus();
        button.removeAttribute('data-cta-busy');
        restoreAttribute(button, 'aria-disabled', disabled);
      }
      button.dispatchEvent(
        new CustomEvent('emulsify:busy', { bubbles: true, detail: { busy } }),
      );
    }

    /**
     * Intercepts activation before disclosure, form and project handlers.
     *
     * @param {MouseEvent|KeyboardEvent} event - Button input.
     */
    function guard(event) {
      if (!status || ('key' in event && !['Enter', ' '].includes(event.key)))
        return;
      event.preventDefault();
      event.stopImmediatePropagation();
    }

    /** Restores the button as rendered, including an initial busy state. */
    function cleanup() {
      controller.abort();
      if (status) {
        clearStatus();
        restoreAttribute(button, 'aria-disabled', disabled);
        button.removeAttribute('data-cta-busy');
      }
      if (enableOnAttach) button.disabled = true;
      if (initial) {
        button.setAttribute('aria-disabled', 'true');
        button.setAttribute('data-cta-busy', 'true');
      }
    }

    actions.set(button, { setBusy, cleanup });
    for (const type of ['mousedown', 'click', 'keydown', 'keypress', 'keyup'])
      button.addEventListener(type, guard, { capture: true, signal });
    if (enableOnAttach) button.disabled = false;
    if (initial) setBusy(true, true);
  }

  /**
   * Listen in capture so a project can send a non-bubbling request directly
   * to a button. Ordinary CTAs need no listeners until work starts.
   *
   * @param {CustomEvent} event - Project request.
   */
  function requestBusy(event) {
    const button = event.target;
    const busy = event.detail?.busy;
    if (
      button.tagName !== 'BUTTON' ||
      !button.hasAttribute('data-cta-busy-label') ||
      typeof busy !== 'boolean'
    )
      return;
    if (busy && once(busyId, [button]).length) attachBusy(button);
    actions.get(button)?.setBusy(busy);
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
     * Enhances buttons and pairs disclosures with their regions.
     *
     * @param {Document|Element|DocumentFragment} [context=document] - Root to enhance.
     */
    attach(context = document) {
      const doc = context.ownerDocument ?? context;
      if (once(requestsId, [doc.documentElement]).length)
        doc.addEventListener('emulsify:set-busy', requestBusy, true);
      for (const button of once(
        busyId,
        buttonsIn(context, '.js-cta__button'),
      )) {
        if (button.tagName === 'BUTTON') attachBusy(button);
      }
      for (const toggle of buttonsIn(context, '.js-cta')) {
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
      const doc = context.ownerDocument ?? context;
      if (context === doc || context === doc.documentElement) {
        doc.removeEventListener('emulsify:set-busy', requestBusy, true);
        once.remove(requestsId, [doc.documentElement]);
      }
      const buttons = Array.from(once.find(busyId, context));
      if (actions.has(context)) buttons.push(context);
      for (const button of once.remove(busyId, buttons)) {
        actions.get(button)?.cleanup();
        actions.delete(button);
      }
      for (const toggle of once.remove(onceId, buttonsIn(context, '.js-cta'))) {
        cleanups.get(toggle)?.();
        cleanups.delete(toggle);
      }
    },
  };
})();
