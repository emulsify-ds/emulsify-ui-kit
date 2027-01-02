/**
 * @file Drupal.behaviors.emulsifyTooltip attaches once with emulsify-tooltip
 * to .js-tooltip. data-tooltip-type selects a plain keyboard, pointer and
 * touch hint or a rich disclosure. data-tooltip-placement positions the
 * .js-tooltip__panel. Plain hints describe their control unless its name
 * already says the same thing. Rich buttons expose aria-expanded. Escape
 * dismisses only this layer and restores focus from a rich panel. Unload
 * releases listeners, timers, measurements and the once marker.
 */

import { canPreview } from '../../util/popover.js';

/** Keep behavior state private across Drupal Ajax attachments. */
(function registerTooltip() {
  const selector = '.js-tooltip';
  const key = 'emulsify-tooltip';
  const cleanups = new WeakMap();
  let active;
  let previous;
  let closedAt;

  /**
   * Includes a Drupal Ajax fragment that is itself a component.
   *
   * @param {Document|DocumentFragment|Element} context - Root of the update.
   * @returns {Element[]|NodeListOf<Element>} Matching tooltip roots.
   */
  function rootsIn(context) {
    const descendants = context.querySelectorAll(selector);
    return context.matches?.(selector)
      ? [context, ...descendants]
      : descendants;
  }

  /**
   * Reads a button or link's explicit label before falling back to its contents.
   *
   * @param {HTMLElement} control - Trigger supplied through the slot.
   * @returns {string} Name to compare with the optional hint.
   */
  function controlName(control) {
    const labels = [];
    for (const id of control.getAttribute('aria-labelledby')?.split(/\s+/) ??
      []) {
      const label = control.ownerDocument.getElementById(id);
      if (label) labels.push(label.textContent);
    }
    if (labels.length) return labels.join(' ');
    if (control.ariaLabel) return control.ariaLabel;
    const copy = control.cloneNode(true);
    for (const child of [...copy.getElementsByTagName('*')]) {
      if (child.hidden || child.ariaHidden === 'true') child.remove();
      else if (child.localName === 'img') child.replaceWith(child.alt);
    }
    return copy.textContent.trim() || control.title;
  }

  /**
   * Adds the hint to existing descriptions, avoiding a repeated name.
   *
   * @param {HTMLElement} control - Annotated trigger.
   * @param {HTMLElement} panel - Plain text hint.
   */
  function describe(control, panel) {
    const name = controlName(control).trim().replace(/\s+/g, ' ');
    if (name === panel.textContent.trim().replace(/\s+/g, ' ')) {
      panel.setAttribute('aria-hidden', 'true');
      panel.removeAttribute('role');
      return;
    }
    panel.setAttribute('role', 'tooltip');
    panel.removeAttribute('aria-hidden');
    const ids = new Set(control.getAttribute('aria-describedby')?.split(/\s+/));
    ids.add(panel.id);
    control.setAttribute('aria-describedby', [...ids].join(' ').trim());
  }

  /**
   * Centers a hint on the control and flips toward available space. Unlike
   * Action Menu, it never docks, aligns to a corner or keeps a fixed header.
   *
   * @param {HTMLElement} control - Trigger, including inside a scrolled table.
   * @param {HTMLElement} panel - Top-layer tooltip.
   * @param {string} placement - Logical side requested by the caller.
   */
  function measure(control, panel, placement) {
    const gap = 8;
    const doc = control.ownerDocument;
    const { clientWidth, clientHeight } = doc.documentElement;
    const button = control.getBoundingClientRect();
    const width = panel.offsetWidth;
    let height = panel.scrollHeight + panel.offsetHeight - panel.clientHeight;
    let top = (button.top + button.bottom - height) / 2;
    let left = (button.left + button.right - width) / 2;
    let side;
    const before = button.left - 2 * gap;
    const after = clientWidth - button.right - 2 * gap;
    if (
      ['start', 'end'].includes(placement) &&
      Math.max(before, after) >= width
    ) {
      const rtl = doc.defaultView.getComputedStyle(control).direction === 'rtl';
      const onLeft =
        placement === (rtl ? 'end' : 'start') ? before >= width : after < width;
      side = onLeft ? 'left' : 'right';
      left = onLeft ? button.left - width - gap : button.right + gap;
      panel.style.removeProperty('--local-tooltip-height');
    } else {
      const above = button.top - 2 * gap;
      const below = clientHeight - button.bottom - 2 * gap;
      const upward =
        placement !== 'below'
          ? above >= height || (below < height && above > below)
          : below < height && above > below;
      side = upward ? 'above' : 'below';
      const room = Math.max(0, upward ? above : below);
      panel.style.setProperty('--local-tooltip-height', room + 'px');
      height = Math.min(room, height);
      top = upward ? button.top - height - gap : button.bottom + gap;
    }
    panel.dataset.tooltipPositioned = '';
    panel.dataset.tooltipSide = side;
    panel.style.setProperty(
      '--local-tooltip-left',
      Math.max(gap, Math.min(left, clientWidth - gap - width)) + 'px',
    );
    panel.style.setProperty(
      '--local-tooltip-top',
      Math.max(gap, Math.min(top, clientHeight - gap - height)) + 'px',
    );
  }

  /**
   * Tracks geometry only while visible, retaining the last position for exit.
   *
   * @param {HTMLElement} control - Trigger for the top-layer tooltip.
   * @param {HTMLElement} panel - The panel being positioned.
   * @param {string} placement - Preferred side of the control.
   * @param {AbortSignal} signal - Lifetime of the open tooltip.
   */
  function follow(control, panel, placement, signal) {
    const view = control.ownerDocument.defaultView;
    const anchors = view.CSS?.supports(
      '(position-area: block-start) and (position-try-fallbacks: flip-block) and (anchor-scope: --tooltip)',
    );

    /** Derives motion direction from the side chosen by the browser. */
    function place() {
      if (!anchors) {
        measure(control, panel, placement);
        return;
      }
      const box = panel.getBoundingClientRect();
      const button = control.getBoundingClientRect();
      if (box.bottom <= button.top) panel.dataset.tooltipSide = 'above';
      else if (box.top >= button.bottom) panel.dataset.tooltipSide = 'below';
      else
        panel.dataset.tooltipSide = box.left >= button.right ? 'right' : 'left';
    }

    // Resolve a possible flip before starting movement away from the control.
    if (!panel.hasAttribute('data-tooltip-instant'))
      panel.dataset.tooltipMeasuring = '';
    const frame = view.requestAnimationFrame(
      /** Flush the starting position before transitioning to the final one. */
      () => {
        place();
        if (panel.hasAttribute('data-tooltip-measuring')) {
          view.getComputedStyle(panel).translate;
          panel.removeAttribute('data-tooltip-measuring');
        }
      },
    );
    const observer = new view.ResizeObserver(place);
    observer.observe(control);
    observer.observe(panel);
    view.addEventListener('resize', place, { signal });
    view.addEventListener('scroll', place, { signal, capture: true });
    signal.addEventListener(
      'abort',
      /** Discards work queued before dismissal. */
      () => {
        view.cancelAnimationFrame(frame);
        observer.disconnect();
        panel.removeAttribute('data-tooltip-measuring');
      },
    );
  }

  /**
   * Attaches an instance and records the original attributes for Drupal unload.
   *
   * @param {HTMLElement} root - One tooltip, including its trigger slot.
   */
  function enhance(root) {
    const panel = root.querySelector(':scope > .js-tooltip__panel');
    // Accept the caller's own control without requiring kit classes in a slot.
    const control =
      root.getElementsByTagName('button')[0] ??
      root.getElementsByTagName('a')[0];
    if (!panel?.showPopover || !control || panel.contains(control)) return;
    const doc = root.ownerDocument;
    const view = doc.defaultView;
    const rich = root.dataset.tooltipType === 'rich';
    const controller = new AbortController();
    const { signal } = controller;
    const initial = rich
      ? [
          [control, 'aria-expanded'],
          [control, 'popovertarget'],
        ]
      : [
          [control, 'aria-describedby'],
          [panel, 'role'],
          [panel, 'aria-hidden'],
        ];
    for (const pair of initial) pair.push(pair[0].getAttribute(pair[1]));
    let visible;
    let timer;
    let hovered = false;
    let pinned = false;
    let touching = false;
    let held = false;
    let pressing = false;
    let fromHover = false;

    /** Dismisses without activating the trigger or changing the page's focus. */
    function close() {
      view.clearTimeout(timer);
      held = false;
      if (visible) panel.hidePopover();
    }

    /** Keeps only one tooltip visible, skipping motion on a quick handoff. */
    function open() {
      // A native activation can reopen the panel during its leave delay.
      view.clearTimeout(timer);
      const instant =
        active || (previous !== panel && Date.now() - closedAt < 300);
      if (active) {
        active.dataset.tooltipInstant = '';
        active.hidePopover();
      }
      panel.toggleAttribute('data-tooltip-instant', Boolean(instant));
      active = panel;
      visible = new AbortController();
      const options = { signal: visible.signal, capture: true };
      follow(control, panel, root.dataset.tooltipPlacement, visible.signal);
      view.addEventListener(
        'keydown',
        /**
         * Consume Escape before an enclosing dialog or another popover.
         *
         * @param {KeyboardEvent} event - Page key press.
         */
        (event) => {
          if (event.key !== 'Escape') return;
          event.preventDefault();
          event.stopPropagation();
          close();
        },
        options,
      );
      if (!rich) {
        // Engines that interpret hint as manual have no light dismissal.
        doc.addEventListener(
          'pointerdown',
          /**
           * Dismiss the hint while leaving the outside control usable.
           *
           * @param {PointerEvent} event - Press anywhere on this page.
           */
          (event) => {
            if (!root.contains(event.target)) close();
          },
          options,
        );
      }
    }

    /** Follows both button activation and browser-driven light dismissal. */
    function closed() {
      visible?.abort();
      visible = null;
      pinned = false;
      if (active === panel) {
        active = null;
        previous = panel;
        closedAt = Date.now();
      }
      if (rich && panel.contains(doc.activeElement))
        control.focus({ preventScroll: true });
    }

    panel.addEventListener(
      'beforetoggle',
      /**
       * Synchronizes ARIA at the start of the transition.
       *
       * @param {ToggleEvent} event - Incoming native popover state.
       */
      (event) => {
        const opening = event.newState === 'open';
        if (rich) control.setAttribute('aria-expanded', String(opening));
        if (opening) {
          open();
          pinned = rich && !fromHover;
        } else closed();
      },
      { signal },
    );

    /** Shows an optional hint unless its button already has an open surface. */
    function show() {
      if (
        visible ||
        !panel.isConnected ||
        control.disabled ||
        control.ariaDisabled === 'true' ||
        !canPreview(control, panel, active)
      )
        return;
      if (rich) panel.showPopover({ source: control });
      else panel.showPopover();
    }

    /** Never let a passing pointer displace a pressed disclosure. */
    function reveal() {
      if (!hovered) return;
      fromHover = true;
      show();
      fromHover = false;
    }

    /**
     * Keeps the pointer free to cross the gap and read the panel.
     *
     * @param {PointerEvent} event - Arrival at the panel or its control.
     */
    function enter(event) {
      if (event.pointerType === 'touch') return;
      hovered = true;
      view.clearTimeout(timer);
      if (visible || event.currentTarget === panel) return;
      if (
        active?.getAttribute('popover') === 'hint' ||
        (previous !== panel && Date.now() - closedAt < 300)
      )
        reveal();
      else timer = view.setTimeout(reveal, 500);
    }

    /** Waits for a pointer crossing the gap, preserving a focused hint. */
    function leave() {
      if (
        hovered ||
        pinned ||
        touching ||
        panel.contains(doc.activeElement) ||
        (!rich && doc.activeElement === control)
      )
        return;
      view.clearTimeout(timer);
      if (visible) timer = view.setTimeout(close, 200);
    }

    for (const node of [control, panel]) {
      node.addEventListener('pointerenter', enter, { signal });
      node.addEventListener(
        'pointerleave',
        /**
         * Stops the hover delay when the pointer leaves either surface.
         *
         * @param {PointerEvent} event - Departure from the control or panel.
         */
        (event) => {
          if (event.pointerType === 'touch') return;
          hovered = false;
          leave();
        },
        { signal },
      );
    }
    root.addEventListener('focusout', leave, { signal });

    if (rich) {
      control.setAttribute('popovertarget', panel.id);
      const expanded = panel.matches('.js-tooltip__panel:popover-open');
      control.setAttribute('aria-expanded', String(expanded));
      if (expanded) {
        open();
        pinned = true;
      }
      panel.addEventListener(
        'focusin',
        /** Keep a hovered panel open when focus moves into an action. */
        () => {
          view.clearTimeout(timer);
        },
        { signal },
      );
      control.addEventListener(
        'click',
        /**
         * The first activation pins a hovered disclosure. The next is native.
         *
         * @param {MouseEvent} event - Press on the disclosure button.
         */
        (event) => {
          if (!visible || pinned) return;
          event.preventDefault();
          pinned = true;
          view.clearTimeout(timer);
        },
        { signal },
      );
    } else {
      describe(control, panel);
      let returning = false;
      const target = control.popoverTargetElement;
      control.addEventListener(
        'focus',
        /** Keyboard focus bypasses the hover delay. */
        () => {
          if (!pressing && !held && !returning) {
            view.clearTimeout(timer);
            show();
          }
        },
        { signal },
      );
      target?.addEventListener(
        'beforetoggle',
        /**
         * Native focus return occurs inside hidePopover(). A new showPopover()
         * during this step can fail or immediately reopen the dismissed hint.
         *
         * @param {ToggleEvent} event - Disclosure controlled by the same button.
         */
        (event) => {
          returning = event.newState === 'closed';
          close();
        },
        { signal },
      );
      target?.addEventListener(
        'toggle',
        /** Allow subsequent, independent keyboard visits. */
        () => {
          returning = false;
        },
        { signal },
      );
      control.addEventListener(
        'pointerdown',
        /**
         * A touch hold belongs to buttons only. Links keep their context menu.
         *
         * @param {PointerEvent} event - Press on the trigger.
         */
        (event) => {
          close();
          held = false;
          pressing = true;
          if (event.pointerType !== 'touch' || control.localName !== 'button')
            return;
          touching = true;
          timer = view.setTimeout(
            /** Mark a successful hold so its release does not activate the button. */
            () => {
              show();
              held = Boolean(visible);
            },
            500,
          );
        },
        { signal },
      );
      control.addEventListener(
        'pointerup',
        /** Keep the hint readable once the finger is clear. */
        () => {
          pressing = false;
          if (!touching) return;
          touching = false;
          view.clearTimeout(timer);
          // Firefox light-dismisses a hint before pointerup when the press
          // began outside it. Keep the hint visible for the release period.
          if (held && !visible) show();
          if (held) timer = view.setTimeout(close, 1500);
        },
        { signal },
      );
      control.addEventListener(
        'pointercancel',
        /** Scrolling cancels a pending hold. */
        () => {
          pressing = false;
          touching = false;
          close();
        },
        { signal },
      );
      control.addEventListener(
        'touchend',
        /**
         * Chrome can light-dismiss the hint just before a synthesized click.
         * Suppress that mouse sequence only after a successful button hold.
         *
         * @param {TouchEvent} event - Release that would activate the control.
         */
        (event) => {
          if (held && event.cancelable) event.preventDefault();
        },
        { signal, passive: false },
      );
      root.addEventListener(
        'click',
        /**
         * Suppress only the synthetic click of a completed touch hold.
         *
         * @param {MouseEvent} event - Control activation.
         */
        (event) => {
          if (!control.contains(event.target)) return;
          if (held && event.detail) {
            event.preventDefault();
            event.stopPropagation();
            held = false;
          } else close();
        },
        { signal, capture: true },
      );
    }

    cleanups.set(
      root,
      /** Restore server markup so reattachment starts from the same state. */
      () => {
        close();
        controller.abort();
        if (previous === panel) {
          previous = null;
          closedAt = undefined;
        }
        for (const [node, name, value] of initial) {
          if (value === null) node.removeAttribute(name);
          else node.setAttribute(name, value);
        }
        for (const name of ['instant', 'positioned', 'side'])
          panel.removeAttribute('data-tooltip-' + name);
        for (const prop of ['left', 'top', 'height'])
          panel.style.removeProperty('--local-tooltip-' + prop);
      },
    );
  }

  Drupal.behaviors.emulsifyTooltip = {
    /**
     * Marks new component roots once across Drupal attach calls.
     *
     * @param {Document|DocumentFragment|Element} context - Root of the attachment.
     */
    attach(context) {
      once(key, rootsIn(context)).forEach(enhance);
    },

    /**
     * Releases the once key when Drupal unloads component markup.
     *
     * @param {Document|DocumentFragment|Element} context - Root being detached.
     * @param {object} settings - Settings supplied by Drupal.
     * @param {string} trigger - Reason for the detach call.
     */
    detach(context, settings, trigger) {
      if (trigger !== 'unload') return;
      for (const root of once.remove(key, rootsIn(context))) {
        cleanups.get(root)?.();
        cleanups.delete(root);
      }
    },
  };
})();
