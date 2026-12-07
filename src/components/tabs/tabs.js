/**
 * @file Enhances .js-tabs sets with roving focus and automatic selection.
 *
 * .js-tabs__nav delegates focus, click, and Left, Right, Home, and End keys
 * for .js-tabs__tab buttons. aria-controls and aria-labelledby identify each
 * .js-tabs__panel under .js-tabs__panels. Selection updates aria-selected,
 * panel visibility and tab stops, and data-tabs-enhanced identifies initialized
 * markup. beforematch selects a panel found by the browser without moving focus.
 * Drupal.behaviors.emulsifyTabs uses once() to attach widgets and clears their
 * listeners and markers on unload.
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
    const defaultIndex = Math.max(
      0,
      tabs.findIndex(
        /**
         * Looks for the selected tab declared in the initial markup.
         *
         * @param {HTMLElement} tab - A tab from the validated set.
         * @returns {boolean} Whether the tab is marked as selected.
         */
        (tab) => tab.getAttribute('aria-selected') === 'true',
      ),
    );

    /**
     * Keeps one visible panel and one tab in the sequential focus order.
     *
     * @param {number} index - The position of the active tab.
     */
    function select(index) {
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
      if (focusWouldHide) pairs[index].panel.focus({ preventScroll: true });
    }

    /**
     * Selects the tab named by a valid tab or panel fragment.
     */
    function selectFragment() {
      let fragment;
      try {
        fragment = decodeURIComponent(window.location.hash.slice(1));
      } catch {
        return;
      }
      const index = pairs.findIndex(
        /**
         * Allows deep links to use the ID of either side of a tab pair.
         *
         * @param {TabPair} pair - A validated tab relationship.
         * @param {HTMLElement} pair.tab - The paired tab.
         * @param {HTMLElement} pair.panel - The paired panel.
         * @returns {boolean} Whether either ID matches the fragment.
         */
        ({ tab, panel }) => [tab.id, panel.id].includes(fragment),
      );
      if (index !== -1) select(index);
    }

    select(defaultIndex);
    selectFragment();
    window.addEventListener('hashchange', selectFragment, options);

    widget.addEventListener(
      'beforematch',
      /**
       * Synchronizes selection before the browser reveals an owned panel.
       *
       * @param {Event} event - The browser's reveal event for the matching panel.
       */
      (event) => {
        const index = pairs.findIndex(
          /**
           * Identifies a panel owned by this widget.
           *
           * @param {TabPair} pair - A validated tab relationship.
           * @param {HTMLElement} pair.panel - The paired panel.
           * @returns {boolean} Whether this panel is about to be revealed.
           */
          ({ panel }) => panel === event.target,
        );
        if (index !== -1) select(index);
      },
      options,
    );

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
        // Preserve the current history entry while recording the new selection.
        window.history.replaceState(
          window.history.state,
          '',
          '#' + pairs[index].panel.id,
        );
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
        tabs[destinations[event.key]].focus();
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
