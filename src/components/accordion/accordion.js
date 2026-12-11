/**
 * @file Coordinates Accordion bulk buttons and fragment links.
 *
 * CTA owns individual disclosure states and native button activation.
 * .js-accordion__bulk uses data-accordion-bulk to request states through
 * emulsify:set-expanded. Drupal.behaviors.emulsifyAccordion uses once() for
 * roots and toggles. Unload releases listeners and restores bulk button states.
 */

Drupal.behaviors.emulsifyAccordion =
  /**
   * Creates the Accordion behavior and keeps per-instance restoration state.
   *
   * @returns {object} Drupal attachment and unload handlers for Accordion.
   */
  (() => {
    const rootSelector = '.js-accordion';
    const itemSelector = '.js-accordion__item';
    const toggleSelector = '.js-accordion__toggle';
    const bulkSelector = '.js-accordion__bulk';
    const rootCleanups = new WeakMap();
    const fragments = new WeakMap();

    /**
     * Searches a context that can itself match the hook.
     *
     * @param {Document|DocumentFragment|Element} context - Subtree being processed.
     * @param {string} selector - Static behavior hook.
     * @returns {Element[]} The matching context and descendants.
     */
    const within = (context, selector) => [
      ...(context.matches?.(selector) ? [context] : []),
      ...context.querySelectorAll(selector),
    ];

    /**
     * Finds controls without including those within a nested Accordion.
     *
     * @param {Element} root - Accordion that owns the controls.
     * @param {string} selector - The control hook.
     * @returns {Element[]} Controls belonging to this instance.
     */
    const owned = (root, selector) =>
      [...root.querySelectorAll(selector)].filter(
        /**
         * Checks the candidate's closest root.
         *
         * @param {Element} element - Candidate control.
         * @returns {boolean} Whether this root owns the control.
         */
        (element) => element.closest(rootSelector) === root,
      );

    /**
     * Resolves the region while keeping item relationships local.
     *
     * @param {Element} toggle - CTA button naming the region.
     * @returns {HTMLElement|null} Region when its nearest item owns the button.
     */
    function panelFor(toggle) {
      const item = toggle.closest(itemSelector);
      const panel = toggle.ownerDocument.getElementById(
        toggle.getAttribute('aria-controls'),
      );
      return item && panel?.closest(itemSelector) === item ? panel : null;
    }

    /**
     * Requests a state change from CTA.
     *
     * @param {Element} toggle - CTA button that owns the region state.
     * @param {boolean} expanded - Whether the region should be available.
     */
    function requestExpanded(toggle, expanded) {
      toggle.dispatchEvent(
        new CustomEvent('emulsify:set-expanded', { detail: { expanded } }),
      );
    }

    /**
     * Saves an attribute so its original value or absence can be restored.
     *
     * @param {Element} element - Element to be enhanced.
     * @param {string} name - Attribute Accordion will change.
     * @returns {Function} Restores the original attribute.
     */
    function preserveAttribute(element, name) {
      const value = element.getAttribute(name);
      /** Restores the captured attribute. */
      return () => {
        if (value === null) element.removeAttribute(name);
        else element.setAttribute(name, value);
      };
    }

    /**
     * Finds toggles that have active CTA listeners.
     *
     * @param {Element} root - Accordion with affected controls.
     * @returns {Element[]} Enhanced toggles belonging to this Accordion.
     */
    function readyToggles(root) {
      return once.filter(
        'emulsify-accordion-toggle',
        owned(root, toggleSelector),
      );
    }

    /**
     * Exposes whether a button's region is expanded.
     *
     * @param {Element} toggle - CTA button controlling a region.
     * @returns {boolean} Whether CTA reports the region expanded.
     */
    function isExpanded(toggle) {
      return toggle.getAttribute('aria-expanded') === 'true';
    }

    /**
     * Keeps bulk buttons focusable while marking redundant actions unavailable.
     *
     * @param {Element} root - Accordion whose disclosures may have changed.
     */
    function updateControls(root) {
      const toggles = readyToggles(root);
      if (!toggles.length) return;
      const allOpen = toggles.every(isExpanded);
      const allClosed = !toggles.some(isExpanded);
      for (const button of owned(root, bulkSelector)) {
        const unavailable = String(
          button.dataset.accordionBulk === 'expand' ? allOpen : allClosed,
        );
        if (button.getAttribute('aria-disabled') !== unavailable) {
          button.setAttribute('aria-disabled', unavailable);
        }
      }
    }

    /**
     * Requests the selected bulk action for this Accordion's disclosures.
     *
     * @param {MouseEvent} event - Native button activation bubbling to the root.
     */
    function bulkClick(event) {
      const root = event.currentTarget;
      const button = event.target.closest?.(bulkSelector);
      if (
        button?.closest(rootSelector) !== root ||
        button.getAttribute('aria-disabled') === 'true'
      ) {
        return;
      }
      for (const toggle of readyToggles(root)) {
        requestExpanded(toggle, button.dataset.accordionBulk === 'expand');
      }
    }

    /**
     * Records a toggle once CTA can respond to Accordion's state requests.
     *
     * @param {HTMLElement} toggle - CTA button owning this item.
     * @returns {boolean} Whether this toggle is newly ready.
     */
    function prepareToggle(toggle) {
      return Boolean(
        panelFor(toggle) &&
        once.filter('emulsify-cta-toggle', [toggle]).length &&
        once('emulsify-accordion-toggle', [toggle]).length,
      );
    }

    /**
     * Opens the item and its ancestor panels when a fragment points into them.
     *
     * @param {Document} doc - Document whose URL supplies the fragment.
     */
    function openFragment(doc) {
      let id = doc.defaultView.location.hash.slice(1);
      try {
        id = decodeURIComponent(id);
      } catch {
        // An invalid escape should not interrupt behavior attachment.
      }
      const target = id ? doc.getElementById(id) : null;
      let opened = false;
      for (
        let item = target?.closest(itemSelector);
        item;
        item = item.parentElement?.closest(itemSelector)
      ) {
        const toggle = item.querySelector(toggleSelector);
        if (
          toggle?.closest(itemSelector) === item &&
          !toggle.hidden &&
          !isExpanded(toggle)
        ) {
          requestExpanded(toggle, true);
          opened ||= isExpanded(toggle);
        }
      }
      if (opened) target.scrollIntoView?.();
    }

    /**
     * Syncs bulk controls after CTA attaches or changes state.
     *
     * @param {CustomEvent} event - CTA's disclosure state notification.
     */
    function toggleChanged(event) {
      const toggle = event.target;
      const root = event.currentTarget;
      if (
        !toggle.matches?.(toggleSelector) ||
        toggle.closest(rootSelector) !== root ||
        event.detail?.region !== panelFor(toggle)
      ) {
        return;
      }
      if (prepareToggle(toggle)) openFragment(root.ownerDocument);
      updateControls(root);
    }

    return {
      /**
       * Enhances roots and reconciles items CTA attached earlier or via AJAX.
       *
       * @param {Document|DocumentFragment|Element} context - Attachment subtree.
       */
      attach(context) {
        const roots = new Set(within(context, rootSelector));
        const parent = context.closest?.(rootSelector);
        if (parent) roots.add(parent);
        if (!roots.size) return;

        const doc = context.ownerDocument ?? context;
        if (once('emulsify-accordion-fragment', [doc.documentElement]).length) {
          const controller = new AbortController();
          fragments.set(doc, controller);
          doc.defaultView.addEventListener(
            'hashchange',
            /** Reveals a newly linked panel. */
            () => {
              openFragment(doc);
            },
            { signal: controller.signal },
          );
        }
        let enhanced = false;
        for (const root of roots) {
          if (once('emulsify-accordion', [root]).length) {
            const restorers = [];
            for (const button of owned(root, bulkSelector)) {
              restorers.push(preserveAttribute(button, 'aria-disabled'));
            }
            rootCleanups.set(root, restorers);
            root.addEventListener('click', bulkClick);
            root.addEventListener('emulsify:toggle', toggleChanged);
          }
          for (const toggle of owned(root, toggleSelector)) {
            if (prepareToggle(toggle)) enhanced = true;
          }
          updateControls(root);
        }
        if (enhanced) openFragment(doc);
      },

      /**
       * Restores Accordion-owned markup before its context is removed.
       *
       * @param {Document|DocumentFragment|Element} context - Detachment subtree.
       * @param {object} settings - Drupal settings supplied by the lifecycle hook.
       * @param {string} trigger - Drupal lifecycle reason for detaching.
       */
      detach(context, settings, trigger) {
        if (trigger !== 'unload') return;
        once.remove(
          'emulsify-accordion-toggle',
          within(context, toggleSelector),
        );
        for (const root of once.remove(
          'emulsify-accordion',
          within(context, rootSelector),
        )) {
          root.removeEventListener('click', bulkClick);
          root.removeEventListener('emulsify:toggle', toggleChanged);
          for (const restore of rootCleanups.get(root) ?? []) restore();
          rootCleanups.delete(root);
        }
        const parent = context.closest?.(rootSelector);
        if (parent && rootCleanups.has(parent)) updateControls(parent);
        const doc = context.ownerDocument ?? context;
        if (
          !once.filter('emulsify-accordion', within(doc, rootSelector)).length
        ) {
          fragments.get(doc)?.abort();
          fragments.delete(doc);
          once.remove('emulsify-accordion-fragment', [doc.documentElement]);
        }
      },
    };
  })();
