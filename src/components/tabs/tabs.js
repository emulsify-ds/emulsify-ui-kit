/**
 * @file Enhances .js-tabs sets with roving focus and automatic selection.
 *
 * .js-tabs__nav delegates focus, click, and Left, Right, Home, and End keys
 * for .js-tabs__tab buttons. aria-controls and aria-labelledby identify each
 * .js-tabs__panel under .js-tabs__panels. Selection updates aria-selected,
 * panel visibility and tab stops, and data-tabs-enhanced identifies initialized
 * markup. beforematch selects a panel found by the browser without moving focus.
 * Clicks and navigation keys replace the URL fragment. The capture phase of
 * emulsify:fragment reveals nested panels from the outside in without focus.
 * data-tabs-fragment applies scroll clearance just for the linked list.
 * An overflowing list scrolls horizontally to reveal the selection, even
 * when a fragment or a browser match selects a tab without focusing it.
 * Without scroll-state queries, data-tabs-overflow enables a scroll timeline.
 * Without either CSS feature, data-tabs-scroll-start and data-tabs-scroll-end
 * mark the edges with more tabs beyond them.
 * Drupal.behaviors.emulsifyTabs uses the emulsify-tabs once key and releases
 * listeners, resize observation, pending scrolling and markers on unload.
 */

/**
 * Records both sides of a tab relationship while validating the markup.
 *
 * @typedef {object} TabPair
 * @property {HTMLElement} tab - The button controlling a panel.
 * @property {HTMLElement|undefined} panel - The panel referred to by aria-controls.
 */

/**
 * Registers the tabs behavior with an independent cleanup map.
 */
(() => {
  const selector = '.js-tabs';
  const behaviorId = 'emulsify-tabs';
  const cleanups = new WeakMap();

  /**
   * Includes the context itself when Drupal updates a single tabs widget.
   *
   * @param {Document|DocumentFragment|Element} context - The affected subtree.
   * @returns {Element[]} The widgets within the lifecycle context.
   */
  function widgetsIn(context) {
    const widgets = [...context.querySelectorAll(selector)];
    if (context.matches?.(selector)) widgets.unshift(context);
    return widgets;
  }

  /**
   * Changes an attribute only when its value or presence differs.
   * @param {HTMLElement} element - The tab or panel to update.
   * @param {string} name - The HTML attribute name.
   * @param {string|null} value - The new value, or null to remove the attribute.
   */
  function syncAttribute(element, name, value) {
    if (element.getAttribute(name) === value) return;
    if (value === null) element.removeAttribute(name);
    else element.setAttribute(name, value);
  }

  /**
   * Enables a valid tab set while preserving the static panels as a fallback.
   *
   * @param {HTMLElement} widget - The tabs instance being initialized.
   */
  function enhance(widget) {
    const list = widget.querySelector(':scope > .js-tabs__nav');
    if (!list) return;

    const tabs = [...list.children]
      .map(
        /**
         * Resolves each direct navigation item to its own tab button.
         *
         * @param {Element} item - An item in the tablist.
         * @returns {Element|null} The item's tab button when present.
         */
        (item) => item.querySelector(':scope > .js-tabs__tab'),
      )
      .filter(Boolean);
    const panels = new Map(
      [
        ...widget.querySelectorAll(
          ':scope > .js-tabs__panels > .js-tabs__panel',
        ),
      ].map(
        /**
         * Indexes a panel by the ID its tab references.
         *
         * @param {HTMLElement} panel - A panel within this widget.
         * @returns {Array<string|HTMLElement>} The panel ID and element for the map.
         */
        (panel) => [panel.id, panel],
      ),
    );
    const pairs = tabs.map(
      /**
       * Associates a tab with the panel it declares as its target.
       *
       * @param {HTMLElement} tab - The tab to pair.
       * @returns {TabPair} The tab and its possible panel.
       */
      (tab) => ({
        tab,
        panel: panels.get(tab.getAttribute('aria-controls')),
      }),
    );
    // Hide orphaned controls when a composed override cannot form a tab set.
    if (
      !tabs.length ||
      panels.size !== tabs.length ||
      pairs.some(
        /**
         * Requires the panel to identify its tab as its accessible label.
         *
         * @param {TabPair} pair - The candidate relationship.
         * @param {HTMLElement} pair.tab - The controlling tab.
         * @param {HTMLElement|undefined} pair.panel - The panel to verify.
         * @returns {boolean} Whether the relationship is incomplete or reversed.
         */
        ({ tab, panel }) => panel?.getAttribute('aria-labelledby') !== tab.id,
      ) ||
      new Set(
        pairs.map(
          /**
           * Collects targets so a panel shared by multiple tabs can be detected.
           *
           * @param {TabPair} pair - A candidate tab relationship.
           * @param {HTMLElement|undefined} pair.panel - The target within the pair.
           * @returns {HTMLElement|undefined} The panel referenced by this tab.
           */
          ({ panel }) => panel,
        ),
      ).size !== tabs.length
    ) {
      const originalHidden = list.getAttribute('hidden');
      list.hidden = true;
      cleanups.set(
        widget,
        /** Restores the server-rendered tab list. */
        () => {
          syncAttribute(list, 'hidden', originalHidden);
        },
      );
      return;
    }

    const controller = new AbortController();
    const options = { signal: controller.signal };
    const panelAttributes = pairs.map(
      /**
       * Preserves the attributes selection changes for unload.
       *
       * @param {TabPair} pair - A validated tab relationship.
       * @param {HTMLElement} pair.panel - The associated content.
       * @returns {object} The panel's original hidden and tabindex attributes.
       */
      ({ panel }) => ({
        hidden: panel.getAttribute('hidden'),
        tabindex: panel.getAttribute('tabindex'),
      }),
    );
    /**
     * Check the current selection in this widget's validated tab list.
     *
     * @param {HTMLElement} tab - A tab in this widget.
     * @returns {boolean} Whether the tab is marked as selected.
     */
    function isSelected(tab) {
      return tab.getAttribute('aria-selected') === 'true';
    }
    const defaultIndex = Math.max(0, tabs.findIndex(isSelected));

    /**
     * Scroll only the row, leaving the document and enclosing panels in place.
     * Physical coordinates handle both writing directions, including negative
     * scrollLeft in RTL. The list padding reserves room for the focus ring.
     *
     * @param {HTMLElement} tab - The newly selected button.
     */
    function revealTab(tab) {
      if (list.scrollWidth <= list.clientWidth) return;
      const track = list.getBoundingClientRect();
      const button = tab.getBoundingClientRect();
      const inset = parseFloat(getComputedStyle(list).paddingInlineStart);
      if (
        button.left < track.left + inset ||
        button.right > track.right - inset
      ) {
        list.scrollBy({
          left: (button.left + button.right - track.left - track.right) / 2,
          behavior: 'instant',
        });
      }
    }

    /**
     * Keeps one visible panel and one tab in the sequential focus order.
     *
     * @param {number} index - The position of the active tab.
     * @param {boolean} [rescueFocus=true] - Move stranded focus except during fragment navigation.
     */
    function select(index, rescueFocus = true) {
      const focused = widget.ownerDocument.activeElement;
      const focusWouldHide = pairs.some(
        /**
         * Checks whether selection will hide the panel containing focus.
         * @param {TabPair} pair - A validated tab and panel relationship.
         * @param {number} position - The position of the pair.
         * @returns {boolean} Whether this panel is about to hide its focused content.
         */
        ({ panel }, position) => position !== index && panel.contains(focused),
      );
      pairs.forEach(
        /**
         * Applies the selection to both sides of the tab relationship.
         *
         * @param {TabPair} pair - A validated tab and panel relationship.
         * @param {HTMLElement} pair.tab - The control whose state is announced.
         * @param {HTMLElement} pair.panel - The associated content.
         * @param {number} position - The tab's index within this widget.
         */
        ({ tab, panel }, position) => {
          const selected = position === index;
          syncAttribute(tab, 'aria-selected', String(selected));
          syncAttribute(tab, 'tabindex', selected ? '0' : '-1');
          syncAttribute(panel, 'hidden', selected ? null : 'until-found');
          syncAttribute(panel, 'tabindex', selected ? '0' : null);
        },
      );
      revealTab(pairs[index].tab);
      if (rescueFocus && focusWouldHide)
        pairs[index].panel.focus({ preventScroll: true });
    }

    /**
     * Records an explicit user selection without navigating or creating history.
     *
     * @param {number} index - The selected pair in this tab list.
     */
    function writeFragment(index) {
      const url = new URL(window.location.href);
      url.hash = pairs[index].panel.id;
      window.history.replaceState(window.history.state, '', url);
    }

    /**
     * Resolves the current link without using its ID in a CSS selector.
     *
     * @returns {Element|null} The linked node or null for missing or malformed links.
     */
    function fragmentTarget() {
      const { hash } = window.location;
      if (!hash) return null;
      try {
        return widget.ownerDocument.getElementById(
          decodeURIComponent(hash.slice(1)),
        );
      } catch {
        return null;
      }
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
     * Reveals this level before nested widgets handle the same fragment.
     *
     * @param {Event|CustomEvent} event - A browser match or a link with a shared scroll destination.
     */
    function revealFragment(event) {
      const { target, detail } = event;
      const index = pairs.findIndex(
        /**
         * Matches either side of a tab pair, including IDs within its content.
         *
         * @param {TabPair} pair - A validated pair in this widget.
         * @returns {boolean} Whether this pair contains the destination.
         */
        ({ tab, panel }) => tab.contains(target) || panel.contains(target),
      );
      if (index === -1 || isHidden(widget)) return;
      const find = event.type === 'beforematch';
      // Fragment navigation can fire beforematch before hashchange. Only
      // rescue focus for a search that would otherwise hide the focused panel.
      select(index, find && !pairs[index].panel.contains(fragmentTarget()));
      if (find) return;

      // An inner component can claim the scroll before the next paint.
      detail.start = list;
      window.cancelAnimationFrame(scrollFrame);
      scrollFrame = window.requestAnimationFrame(
        /** Scroll only the deepest control once all behaviors have attached. */
        () => {
          if (
            detail.start !== list ||
            !target.isConnected ||
            isHidden(target) ||
            window.location.hash !== detail.hash
          )
            return;
          // A panel inserted after navigation may never match :target.
          list.setAttribute('data-tabs-fragment', '');
          list.scrollIntoView({
            block: 'start',
            behavior: window.matchMedia(
              '(prefers-reduced-motion: no-preference)',
            ).matches
              ? 'smooth'
              : 'instant',
          });
          list.removeAttribute('data-tabs-fragment');
        },
      );
    }

    /** Reconcile the URL even when the browser revealed a panel before attach. */
    function selectFragment() {
      const target = fragmentTarget();
      if (widget.contains(target)) {
        target.dispatchEvent(
          new CustomEvent('emulsify:fragment', {
            detail: { hash: window.location.hash },
          }),
        );
      }
    }

    const capture = { ...options, capture: true };
    widget.addEventListener('emulsify:fragment', revealFragment, capture);
    widget.addEventListener('beforematch', revealFragment, capture);
    select(defaultIndex, false);
    selectFragment();
    window.addEventListener('hashchange', selectFragment, options);

    let observer;
    if (!window.CSS?.supports?.('container-type', 'scroll-state')) {
      const timeline = window.CSS?.supports?.(
        'animation-timeline',
        'scroll(self inline)',
      );

      /** Mark hidden edges, allowing for fractional offsets and overscroll. */
      function updateEdges() {
        const max = list.scrollWidth - list.clientWidth;
        if (timeline) {
          list.toggleAttribute('data-tabs-overflow', max > 0);
          return;
        }
        const sign = getComputedStyle(list).direction === 'rtl' ? -1 : 1;
        const start = Math.max(0, Math.min(max, sign * list.scrollLeft));
        list.toggleAttribute('data-tabs-scroll-start', start > 1);
        list.toggleAttribute('data-tabs-scroll-end', max - start > 1);
      }

      /** Reveal the selection again when a fitting row starts overflowing. */
      function resize() {
        const selected = tabs.find(isSelected);
        if (selected) revealTab(selected);
        updateEdges();
      }

      updateEdges();
      if (!timeline) list.addEventListener('scroll', updateEdges, options);
      if (window.ResizeObserver) {
        observer = new window.ResizeObserver(resize);
        observer.observe(list);
        for (const tab of tabs) observer.observe(tab);
      } else window.addEventListener('resize', resize, options);
    }

    list.addEventListener(
      'focusin',
      /**
       * Activates tabs automatically when focus moves to them.
       *
       * @param {FocusEvent} event - The focus event delegated by the tablist.
       */
      (event) => {
        const index = tabs.indexOf(event.target);
        if (index !== -1) select(index);
      },
      options,
    );

    list.addEventListener(
      'click',
      /**
       * Selects a clicked tab and exposes its panel as a shareable fragment.
       *
       * @param {MouseEvent} event - The click delegated by the tablist.
       */
      (event) => {
        const index = tabs.indexOf(event.target.closest?.('.js-tabs__tab'));
        if (index === -1) return;

        select(index);
        writeFragment(index);
      },
      options,
    );

    list.addEventListener(
      'keydown',
      /**
       * Moves roving focus with directional and boundary keys.
       *
       * @param {KeyboardEvent} event - The keystroke delegated by the tablist.
       */
      (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        const index = tabs.indexOf(event.target);
        if (index === -1) return;

        // Match visual direction while wrapping across the first and last tabs.
        const rtl = getComputedStyle(list).direction === 'rtl';
        const destinations = {
          ArrowLeft: (index + (rtl ? 1 : -1) + tabs.length) % tabs.length,
          ArrowRight: (index + (rtl ? -1 : 1) + tabs.length) % tabs.length,
          Home: 0,
          End: tabs.length - 1,
        };
        if (!Object.hasOwn(destinations, event.key)) return;

        event.preventDefault();
        // The delegated focus handler selects the newly focused tab.
        const destination = destinations[event.key];
        tabs[destination].focus();
        writeFragment(destination);
      },
      options,
    );

    widget.setAttribute('data-tabs-enhanced', '');

    cleanups.set(
      widget,
      /**
       * Releases listeners and restores the server-rendered selection.
       */
      () => {
        controller.abort();
        observer?.disconnect();
        list.removeAttribute('data-tabs-overflow');
        list.removeAttribute('data-tabs-scroll-start');
        list.removeAttribute('data-tabs-scroll-end');
        window.cancelAnimationFrame(scrollFrame);
        widget.removeAttribute('data-tabs-enhanced');
        select(defaultIndex);
        pairs.forEach(
          /**
           * Restores the original panel visibility and tab stop.
           *
           * @param {TabPair} pair - A validated tab relationship.
           * @param {HTMLElement} pair.panel - The panel to restore.
           * @param {number} position - The position in the saved panel attributes.
           */
          ({ panel }, position) => {
            for (const [name, value] of Object.entries(
              panelAttributes[position],
            )) {
              syncAttribute(panel, name, value);
            }
          },
        );
      },
    );
  }

  Drupal.behaviors.emulsifyTabs = {
    /**
     * Initializes listeners and focus state once per widget.
     *
     * @param {Document|DocumentFragment|Element} context - The Drupal attachment subtree.
     */
    attach(context) {
      once(behaviorId, widgetsIn(context)).forEach(enhance);
    },
    /**
     * Restores server-rendered markup and clears once() markers on unload.
     *
     * @param {Document|DocumentFragment|Element} context - The subtree being detached.
     * @param {object} settings - The Drupal settings supplied with detach.
     * @param {string} trigger - The Drupal lifecycle reason for detachment.
     */
    detach(context, settings, trigger) {
      if (trigger !== 'unload') return;

      once.remove(behaviorId, widgetsIn(context)).forEach(
        /**
         * Disposes one enhanced widget and forgets its cleanup.
         *
         * @param {HTMLElement} widget - The widget being unloaded.
         */
        (widget) => {
          cleanups.get(widget)?.();
          cleanups.delete(widget);
        },
      );
    },
  };
})();
