/**
 * @file Coordinates Accordion bulk buttons and fragment links.
 *
 * CTA owns individual disclosure states and native button activation.
 * .js-accordion__bulk uses data-accordion-bulk to request states through
 * emulsify:set-expanded. Drupal.behaviors.emulsifyAccordion uses once() for
 * .js-accordion roots and .js-accordion__toggle buttons. After CTA updates
 * aria-expanded, individual clicks (including keyboard activation) link to
 * .js-accordion__item. Capturing emulsify:fragment reveals nested items without
 * moving focus. data-accordion-reveal skips motion for links and beforematch.
 * Folding panels are inert until hidden. Unload restores their interactivity,
 * releases listeners and restores bulk button states.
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
    const folds = new WeakMap();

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
     * Release only the temporary inert state owned by Accordion.
     *
     * @param {Element} panel - A panel reopening, finishing or detaching.
     */
    function releasePanel(panel) {
      if (folds.delete(panel)) panel.removeAttribute('inert');
    }

    /**
     * Keep Tab out while CSS defers hiding the body. Once hidden, the panel
     * must be searchable again, even if the transition was interrupted.
     *
     * @param {HTMLElement} panel - The panel just collapsed by CTA.
     */
    function guardFocus(panel) {
      if (panel.hasAttribute('inert')) return;
      for (const effect of panel.getAnimations?.() ?? []) {
        if (effect.transitionProperty !== 'content-visibility') continue;
        folds.set(panel, effect);
        panel.setAttribute('inert', '');
        /** Ignore stale completions after a rapid close, open and close. */
        function release() {
          if (folds.get(panel) === effect) releasePanel(panel);
        }
        effect.finished.then(release, release);
      }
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
     * Reads encoded links without interpolating IDs into a selector.
     *
     * @param {Document} doc - Document containing the linked item.
     * @returns {Element|null} The current fragment target, when it exists.
     */
    function fragmentTarget(doc) {
      const { hash } = doc.defaultView.location;
      if (!hash) return null;
      try {
        return doc.getElementById(decodeURIComponent(hash.slice(1)));
      } catch {
        return null;
      }
    }

    /**
     * Handles individual activations after CTA has updated the disclosure.
     * Its generic toggle event also fires on attach, bulk actions and search.
     *
     * @param {MouseEvent} event - A pointer or keyboard click bubbling from CTA.
     */
    function itemClick(event) {
      const toggle = event.target.closest?.(toggleSelector);
      if (
        toggle?.closest(rootSelector) !== event.currentTarget ||
        !once.filter('emulsify-accordion-toggle', [toggle]).length
      )
        return;
      const item = toggle.closest(itemSelector);
      const doc = item.ownerDocument;
      const expanded = isExpanded(toggle);
      if (!item.id || (!expanded && fragmentTarget(doc) !== item)) return;

      const { history, location } = doc.defaultView;
      const url = new URL(location.href);
      url.hash = expanded ? item.id : '';
      history.replaceState(history.state, '', url);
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
     * Replays the reveal path when a containing item becomes ready.
     *
     * @param {Document} doc - Document whose URL supplies the fragment.
     * @param {Element} [toggle] - Newly available CTA, omitted on hashchange.
     */
    function openFragment(doc, toggle) {
      const target = fragmentTarget(doc);
      if (
        !target?.closest(itemSelector) ||
        (toggle && !toggle.closest(itemSelector).contains(target))
      )
        return;
      target.dispatchEvent(
        new CustomEvent('emulsify:fragment', {
          detail: { hash: doc.defaultView.location.hash },
        }),
      );
    }

    /**
     * Wait for outer behaviors to reveal their panels, even on late attach.
     *
     * @param {Element} element - Widget or linked element on the reveal path.
     * @returns {boolean} Whether it or a containing element is still hidden.
     */
    function isHidden(element) {
      for (let node = element; node; node = node.parentElement) {
        if (node.hidden) return true;
      }
      return false;
    }

    let scrollFrame;

    /**
     * Opens this Accordion's item before any nested widget handles the link.
     *
     * @param {Event|CustomEvent} event - A browser match or a link with a shared scroll destination.
     */
    function revealFragment(event) {
      const root = event.currentTarget;
      if (isHidden(root)) return;
      const { target, detail } = event;
      const toggle = readyToggles(root).find(
        /**
         * Limits this step to the item owned by the current Accordion.
         *
         * @param {Element} button - A ready CTA toggle.
         * @returns {boolean} Whether the link points into this item.
         */
        (button) => button.closest(itemSelector).contains(target),
      );
      if (!toggle) return;
      const item = toggle.closest(itemSelector);
      item.setAttribute('data-accordion-reveal', '');
      if (!isExpanded(toggle)) requestExpanded(toggle, true);
      // Commit the revealed layout before restoring ordinary toggle motion.
      item.getBoundingClientRect();
      item.removeAttribute('data-accordion-reveal');
      if (event.type === 'beforematch') return;

      detail.start = item;
      const win = root.ownerDocument.defaultView;
      win.cancelAnimationFrame(scrollFrame);
      scrollFrame = win.requestAnimationFrame(
        /** Leave scrolling to a more deeply nested control if one claimed it. */
        () => {
          if (
            detail.start !== item ||
            !target.isConnected ||
            isHidden(target) ||
            win.location.hash !== detail.hash ||
            !rootCleanups.has(root)
          )
            return;
          item.scrollIntoView({
            block: 'start',
            behavior:
              typeof __EMULSIFY_STRUCTURE_ONLY__ === 'undefined' &&
              document.head.dataset.emulsifySkin !== 'none' &&
              win.matchMedia('(prefers-reduced-motion: no-preference)').matches
                ? 'smooth'
                : 'instant',
          });
        },
      );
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
      if (prepareToggle(toggle)) openFragment(root.ownerDocument, toggle);
      else if (event.detail.expanded) releasePanel(event.detail.region);
      else guardFocus(event.detail.region);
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
        for (const root of roots) {
          if (once('emulsify-accordion', [root]).length) {
            const restorers = [];
            for (const button of owned(root, bulkSelector)) {
              restorers.push(preserveAttribute(button, 'aria-disabled'));
            }
            rootCleanups.set(root, restorers);
            root.addEventListener('click', bulkClick);
            root.addEventListener('click', itemClick);
            root.addEventListener('emulsify:fragment', revealFragment, true);
            root.addEventListener('beforematch', revealFragment, true);
            root.addEventListener('emulsify:toggle', toggleChanged);
          }
          for (const toggle of owned(root, toggleSelector)) {
            if (prepareToggle(toggle)) openFragment(doc, toggle);
          }
          updateControls(root);
        }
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
        for (const panel of within(context, '.js-accordion__panel')) {
          releasePanel(panel);
        }
        once.remove(
          'emulsify-accordion-toggle',
          within(context, toggleSelector),
        );
        for (const root of once.remove(
          'emulsify-accordion',
          within(context, rootSelector),
        )) {
          root.removeEventListener('click', bulkClick);
          root.removeEventListener('click', itemClick);
          root.removeEventListener('emulsify:fragment', revealFragment, true);
          root.removeEventListener('beforematch', revealFragment, true);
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
          doc.defaultView.cancelAnimationFrame(scrollFrame);
          fragments.get(doc)?.abort();
          fragments.delete(doc);
          once.remove('emulsify-accordion-fragment', [doc.documentElement]);
        }
      },
    };
  })();
