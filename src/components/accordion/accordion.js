/**
 * @file Coordinates Accordion headings, bulk buttons, and fragment links.
 *
 * CTA owns individual disclosure states and native button activation. In each
 * .js-accordion__item, an emulsify:toggle from .js-accordion__toggle swaps the
 * .js-accordion__static-heading for the interactive heading. .js-accordion__bulk
 * uses data-accordion-bulk to request states through emulsify:set-expanded.
 * Drupal.behaviors.emulsifyAccordion uses once() for roots, heading swaps,
 * and the document fragment listener. Unload restores headings and controls.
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
    const headingCleanups = new WeakMap();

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
     * Finds toggles whose interactive headings have been revealed.
     *
     * @param {Element} root - Accordion with affected controls.
     * @returns {Element[]} Enhanced toggles belonging to this Accordion.
     */
    function readyToggles(root) {
      return owned(root, toggleSelector).filter(
        /**
         * Excludes static items, unprepared items, or a toggle already unloaded by CTA.
         *
         * @param {HTMLElement} toggle - A candidate bulk action target.
         * @returns {boolean} Whether it is ready for disclosure requests.
         */
        (toggle) => headingCleanups.has(toggle) && !toggle.hidden,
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
      const controls = owned(root, '.js-accordion__controls')[0];
      if (controls) controls.hidden = !toggles.length;
      const allOpen = toggles.every(isExpanded);
      const allClosed = !toggles.some(isExpanded);
      for (const button of owned(root, bulkSelector)) {
        const unavailable =
          button.dataset.accordionBulk === 'expand' ? allOpen : allClosed;
        button.setAttribute('aria-disabled', String(unavailable));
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
     * Shows a ready button's heading in place of the static heading.
     *
     * @param {HTMLElement} toggle - CTA button owning this item.
     * @returns {boolean} Whether this attachment revealed a new heading.
     */
    function revealHeading(toggle) {
      if (
        toggle.hidden ||
        !panelFor(toggle) ||
        !once('emulsify-accordion-toggle', [toggle]).length
      ) {
        return false;
      }
      const heading = toggle.parentElement;
      const previous = heading.previousElementSibling;
      const restorers = [preserveAttribute(heading, 'hidden')];
      heading.hidden = false;
      if (previous?.matches('.js-accordion__static-heading')) {
        restorers.push(preserveAttribute(previous, 'hidden'));
        previous.hidden = true;
      }
      headingCleanups.set(toggle, restorers);
      return true;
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
     * Syncs headings and bulk controls after CTA attaches or changes state.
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
      if (revealHeading(toggle)) openFragment(root.ownerDocument);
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
          doc.defaultView.addEventListener(
            'hashchange',
            /** Reveals a newly linked panel. */
            () => {
              openFragment(doc);
            },
          );
        }
        let enhanced = false;
        for (const root of roots) {
          if (once('emulsify-accordion', [root]).length) {
            const controls = owned(root, '.js-accordion__controls')[0];
            const restorers = [];
            for (const button of owned(root, bulkSelector)) {
              restorers.push(preserveAttribute(button, 'aria-disabled'));
            }
            if (controls) restorers.push(preserveAttribute(controls, 'hidden'));
            rootCleanups.set(root, restorers);
            root.addEventListener('click', bulkClick);
            root.addEventListener('emulsify:toggle', toggleChanged);
          }
          for (const toggle of owned(root, toggleSelector)) {
            if (revealHeading(toggle)) enhanced = true;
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
        for (const toggle of once.remove(
          'emulsify-accordion-toggle',
          within(context, toggleSelector),
        )) {
          for (const restore of headingCleanups.get(toggle) ?? []) restore();
          headingCleanups.delete(toggle);
        }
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
      },
    };
  })();
