/**
 * @file Drupal.behaviors.emulsifyTable uses emulsify-table once per
 * .js-table__scroll. Horizontal overflow of .js-table__table gives the
 * wrapper a keyboard stop and region named by data-table-scroll-label.
 * data-table-sticky accounts for .js-header and data-table-select when
 * measuring sticky headers. data-table-hover opts into pointer highlighting
 * without changing focus or ARIA. Unload removes observers, listeners and
 * temporary state so Drupal can attach the table again.
 */

Drupal.behaviors.emulsifyTable = (
  /**
   * Share cleanup functions across Drupal lifecycle calls.
   *
   * @returns {object} Attachment and unload hooks.
   */
  () => {
    const selector = '.js-table__scroll';
    const behaviorId = 'emulsify-table';
    const cleanups = new WeakMap();

    /**
     * Locate scroll wrappers in the current Drupal lifecycle context.
     *
     * @param {Document|DocumentFragment|Element} context - Scope of the Drupal attach or detach pass.
     * @returns {HTMLElement[]} Scroll wrappers inside or at the context root.
     */
    function regionsIn(context) {
      const regions = [...context.querySelectorAll(selector)];
      if (context.matches?.(selector)) regions.unshift(context);
      return regions;
    }

    /**
     * Find a row label at the start, possibly after a selection checkbox.
     *
     * @param {HTMLTableElement} table - Table to measure.
     * @returns {HTMLTableCellElement|null} First eligible row header.
     */
    function rowHeader(table) {
      for (const { cells } of table.rows) {
        const cell = cells[cells[0]?.hasAttribute('data-table-select') ? 1 : 0];
        if (cell?.scope === 'row' && cell.colSpan === 1) return cell;
      }
      return null;
    }

    /**
     * Find the page space occupied by a pinned Header.
     *
     * @param {HTMLElement|null} header - The page Header, if present.
     * @returns {number} Block-start offset in CSS pixels.
     */
    function headerOffset(header) {
      if (!header) return 0;
      const { position, top } = getComputedStyle(header);
      const rect = header.getBoundingClientRect();
      const stuck = position === 'sticky' && rect.top <= parseFloat(top) + 1;
      return stuck || position === 'fixed' ? Math.max(0, rect.bottom) : 0;
    }

    /**
     * Map cells to half-open column intervals. A rowspan occupies its columns
     * only in its own row group, and rowspan="0" extends to the group's end.
     *
     * @param {HTMLTableElement} table - Owner of the cells.
     * @returns {Map} Cell positions, excluding nested tables.
     */
    function columns(table) {
      const spans = new Map();
      let occupied = [];
      for (const row of table.rows) {
        const index = row.sectionRowIndex;
        if (!index) occupied = [];
        let start = 0;
        for (const cell of row.cells) {
          while (occupied[start] > index) start += 1;
          const end = start + cell.colSpan;
          spans.set(cell, { start, end });
          if (cell.rowSpan !== 1) {
            for (let i = start; i < end; i++) {
              occupied[i] = index + (cell.rowSpan || Infinity);
            }
          }
          start = end;
        }
      }
      return spans;
    }

    /**
     * Track pointer changes without listeners on individual cells.
     *
     * @param {HTMLTableElement} table - Table with column highlighting enabled.
     * @param {AbortSignal} signal - Aborted on Drupal unload.
     */
    function followColumn(table, signal) {
      const hover = window.matchMedia('(hover: hover)');
      const highlighted = new Set();
      let current;

      /**
       * Reset the hover on leave, touch, capability change or unload.
       */
      function clear() {
        for (const cell of highlighted)
          cell.removeAttribute('data-table-highlight');
        highlighted.clear();
        current = null;
      }

      /**
       * Highlight all cells intersecting the hovered column or span.
       *
       * @param {PointerEvent} event - Pointer crossing a cell boundary.
       */
      function onOver(event) {
        if (!hover.matches || event.pointerType === 'touch') {
          clear();
          return;
        }
        let cell = event.target;
        while (
          cell.localName !== 'table' &&
          !(cell instanceof HTMLTableCellElement)
        ) {
          cell = cell.parentElement;
        }
        if (current === cell) return;
        const spans = columns(table);
        const target = spans.get(cell);
        // Captions and cells in nested tables are outside this grid.
        if (!target) {
          clear();
          return;
        }
        current = cell;
        for (const [item, { start, end }] of spans) {
          const active = start < target.end && end > target.start;
          item.toggleAttribute('data-table-highlight', active);
          if (active) highlighted.add(item);
          else highlighted.delete(item);
        }
      }

      table.addEventListener('pointerover', onOver, { signal });
      table.addEventListener('pointerleave', clear, { signal });
      table.addEventListener('pointercancel', clear, { signal });
      hover.addEventListener('change', clear, { signal });
      signal.addEventListener('abort', clear);
    }

    /**
     * Connect native scrolling, sticky headers and logical edge shadows.
     *
     * @param {HTMLElement} region - Scroll wrapper around the table.
     */
    function enhance(region) {
      const table = region.querySelector('.js-table__table');
      if (!table) return;
      const controller = new AbortController();
      const { signal } = controller;
      const sticky = region.dataset.tableSticky === 'true';
      const head = sticky && table.tHead;
      const label = sticky && rowHeader(table);
      const selection = label && label.previousElementSibling;
      const header = head && region.ownerDocument.querySelector('.js-header');

      /**
       * Avoid style writes on scroll while an inset stays the same.
       *
       * @param {string} name - Local property suffix.
       * @param {number} pixels - Measured length.
       */
      function inset(name, pixels) {
        const property = `--local-table-${name}`;
        const value = `${pixels}px`;
        if (region.style.getPropertyValue(property) !== value) {
          region.style.setProperty(property, value);
        }
      }

      /**
       * Measure the scroll range and sticky offsets before updating the wrapper.
       */
      function update() {
        const width = region.clientWidth;
        const height = region.clientHeight;
        const max = region.scrollWidth - width;
        const overflow = max > 0;
        const rtl = getComputedStyle(region).direction === 'rtl';
        const offset = Math.max(
          0,
          rtl ? -region.scrollLeft : region.scrollLeft,
        );
        const top = head && !overflow ? headerOffset(header) : 0;
        const headHeight = head ? head.getBoundingClientRect().height : 0;
        const labelWidth =
          overflow && label ? label.getBoundingClientRect().width : 0;
        const wide = labelWidth > width * 0.4;
        // The selection column scrolls away before its row header sticks.
        const before =
          selection && overflow
            ? Math.max(0, selection.getBoundingClientRect().width - offset)
            : 0;
        const box = region.getBoundingClientRect();
        const edges = [];
        if (overflow && offset > 0) edges.push('start');
        // Scroll ranges round to whole pixels even when the scrollport doesn't.
        if (overflow && max - offset > 1) edges.push('end');
        if (
          overflow
            ? region.scrollTop > 0
            : head && box.top < top && box.bottom > top + headHeight
        ) {
          edges.push('top');
        }
        if (
          sticky &&
          overflow &&
          region.scrollHeight - height - region.scrollTop > 1
        ) {
          edges.push('bottom');
        }

        if (
          !region.hasAttribute(
            overflow ? 'data-table-overflow' : 'data-table-fit',
          )
        ) {
          region.toggleAttribute('data-table-overflow', overflow);
          region.toggleAttribute('data-table-fit', !overflow);
          if (overflow) {
            region.setAttribute('tabindex', '0');
            region.setAttribute('role', 'region');
            region.setAttribute('aria-label', region.dataset.tableScrollLabel);
          } else {
            region.removeAttribute('tabindex');
            region.removeAttribute('role');
            region.removeAttribute('aria-label');
          }
        }
        region.toggleAttribute('data-table-wide-head', wide);
        // Gradients have physical directions. Use the same direction as scrollLeft.
        region.toggleAttribute('data-table-rtl', rtl);
        const state = edges.join(' ');
        if (region.dataset.tableEdges !== state)
          region.dataset.tableEdges = state;
        inset('start', wide ? 0 : labelWidth + before);
        inset('height', height);
        inset('head', headHeight);
        inset('top', top);
      }

      const observer = new ResizeObserver(update);
      for (const element of [region, table, head, label, selection, header]) {
        if (element) observer.observe(element);
      }
      region.addEventListener('scroll', update, { passive: true, signal });
      window.addEventListener('resize', update, { signal });
      if (head)
        window.addEventListener('scroll', update, { passive: true, signal });
      if (['columns', 'both'].includes(region.dataset.tableHover)) {
        followColumn(table, signal);
      }
      update();

      /**
       * Release all event handlers and return the wrapper to its initial state.
       */
      function cleanup() {
        controller.abort();
        observer.disconnect();
        for (const attr of [
          'data-table-fit',
          'data-table-overflow',
          'data-table-wide-head',
          'data-table-rtl',
          'data-table-edges',
          'tabindex',
          'role',
          'aria-label',
        ]) {
          region.removeAttribute(attr);
        }
        for (const name of ['start', 'height', 'head', 'top']) {
          region.style.removeProperty(`--local-table-${name}`);
        }
      }

      cleanups.set(region, cleanup);
    }

    return {
      /**
       * Track layout changes on newly attached tables.
       *
       * @param {Document|DocumentFragment|Element} context - Markup being enhanced.
       */
      attach(context) {
        once(behaviorId, regionsIn(context)).forEach(enhance);
      },

      /**
       * Release observers and scroll listeners on Drupal unload.
       *
       * @param {Document|DocumentFragment|Element} context - Markup being detached.
       * @param {object} settings - Settings passed to the Drupal lifecycle hook.
       * @param {string} trigger - Detach reason supplied by Drupal.
       */
      detach(context, settings, trigger) {
        if (trigger !== 'unload') return;
        for (const region of once.remove(behaviorId, regionsIn(context))) {
          cleanups.get(region)?.();
          cleanups.delete(region);
        }
      },
    };
  }
)();
