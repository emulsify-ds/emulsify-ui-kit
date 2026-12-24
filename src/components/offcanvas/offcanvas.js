/**
 * @file Enhances each .js-offcanvas with a .js-offcanvas__trigger, a
 * .js-offcanvas__dialog, and a .js-offcanvas__close control. Reads
 * data-offcanvas-type to open a modal or a manual popover and publishes
 * data-offcanvas-ready for the header. Moves focus into the dialog and handles
 * Escape and outside clicks for panes. Modals keep native keyboard navigation
 * and dismissal, with backdrop click and focus return fallbacks. Browsers
 * without overlay transitions keep an inert exit frame until its fade ends.
 * Drupal.behaviors and once() scope ARIA state and unload cleanup to each
 * instance, restoring the inline dialog on detach.
 */

Drupal.behaviors.emulsifyOffcanvas =
  /**
   * Creates the behavior with cleanup state shared across Drupal AJAX updates.
   *
   * @returns {object} Drupal attachment and unload handlers for Offcanvas instances.
   */
  (() => {
    const selector = '.js-offcanvas';
    const behaviorId = 'emulsify-offcanvas';
    const cleanupByInstance = new WeakMap();
    const openPanes = new Set();

    /**
     * Resolves the nearest dialog so nested dialogs handle their own dismissal.
     *
     * @param {EventTarget|null} element - Target of the delegated event.
     * @returns {HTMLDialogElement|null} The owning dialog when one exists.
     */
    function owningDialog(element) {
      while (element && element.localName !== 'dialog') {
        element = element.parentElement;
      }
      return element ?? null;
    }

    /**
     * Distinguishes the backdrop from padding on the visible dialog itself.
     *
     * @param {MouseEvent} event - Click potentially retargeted from the backdrop.
     * @param {HTMLDialogElement} dialog - Dialog that paints the backdrop.
     * @returns {boolean} Whether the click landed outside the dialog's box.
     */
    function isBackdropClick(event, dialog) {
      if (event.target !== dialog) return false;
      const { left, right, top, bottom } = dialog.getBoundingClientRect();
      const { clientX, clientY } = event;
      return (
        clientX < left || clientX > right || clientY < top || clientY > bottom
      );
    }

    /**
     * Collects wrappers affected by attachment or removal of a Drupal fragment.
     *
     * @param {Document|DocumentFragment|Element} context - Root of the changed page region.
     * @returns {Element[]} Wrappers in the region, including the root when it matches.
     */
    function instancesIn(context) {
      const wrappers = [...context.querySelectorAll(selector)];
      if (context.matches?.(selector)) wrappers.unshift(context);
      return wrappers;
    }

    /**
     * Installs native dialog behavior for a complete wrapper with supported APIs.
     *
     * @param {HTMLElement} wrapper - Instance containing its trigger and dialog.
     */
    function enhance(wrapper) {
      const trigger = wrapper.querySelector(':scope > .js-offcanvas__trigger');
      const dialog = wrapper.querySelector(':scope > .js-offcanvas__dialog');
      const close = dialog?.querySelector('.js-offcanvas__close');
      const modal = dialog?.dataset.offcanvasType === 'modal';
      // Leave the server-rendered content inline until all enhancement hooks work.
      if (
        !trigger ||
        !close ||
        !(modal
          ? typeof dialog.showModal === 'function' &&
            typeof dialog.close === 'function'
          : typeof dialog.showPopover === 'function' &&
            typeof dialog.hidePopover === 'function')
      )
        return;

      const controller = new AbortController();
      const { signal } = controller;
      let exitTimer;

      /**
       * Reads the native state of the modal dialog or top-layer pane.
       *
       * @returns {boolean} Whether the popup is showing.
       */
      const isOpen = () =>
        modal
          ? dialog.open
          : dialog.matches('.js-offcanvas__dialog:popover-open');

      /** Disarm the previous exit when reopening or unloading the dialog. */
      function cancelExit() {
        clearTimeout(exitTimer);
        exitTimer = undefined;
      }

      /**
       * Release the fixed fallback after native dismissal has restored focus.
       * A canceled transition or a missing completion must release it too.
       */
      function finishExit() {
        if (
          !dialog.inert ||
          window.CSS?.supports?.('overlay: auto') ||
          getComputedStyle(dialog).display === 'none'
        )
          return;
        const fade = dialog.getAnimations?.().find(
          /**
           * Match only the dialog's opacity transition.
           * @param {Animation} effect - A running dialog effect.
           * @returns {boolean} Whether this effect fades the panel.
           */
          (effect) => effect.transitionProperty === 'opacity',
        );
        if (!fade) {
          dialog.inert = false;
          return;
        }

        /** Ignore the result of a previous close after a fast reopen. */
        function release() {
          if (exitTimer !== timer) return;
          cancelExit();
          if (!isOpen()) dialog.inert = false;
        }
        const timer = setTimeout(
          release,
          fade.effect.getComputedTiming().endTime + 100,
        );
        exitTimer = timer;
        fade.finished.then(release, release);
      }

      /**
       * Aligns the trigger's accessibility state with the popup.
       *
       * @param {boolean} expanded - Whether the associated dialog is open.
       */
      const setExpanded = (expanded) => {
        trigger.setAttribute('aria-expanded', String(expanded));
        // A closed popup is absent from the accessibility tree.
        if (expanded) trigger.setAttribute('aria-controls', dialog.id);
        else trigger.removeAttribute('aria-controls');
        if (!modal) {
          if (expanded) openPanes.add(dialog);
          else openPanes.delete(dialog);
        }
      };

      /** Closes the popup and returns focus after a pane dismissal. */
      const dismiss = () => {
        if (modal) dialog.close();
        else {
          dialog.hidePopover();
          setExpanded(false);
          trigger.focus({ preventScroll: true });
        }
      };

      // The server-rendered dialog is inline until native behavior is available.
      dialog.open = false;
      if (!modal) dialog.setAttribute('popover', 'manual');
      setExpanded(false);
      trigger.hidden = false;
      close.hidden = false;
      wrapper.dataset.offcanvasReady = 'true';

      // Keep the departing surface out of the tab order while the browser
      // finishes its discrete display transition. Reopening clears inert
      // before native focus placement, even mid-transition.
      dialog.addEventListener(
        'beforetoggle',
        /**
         * Prevents interaction with a closing dialog.
         *
         * @param {ToggleEvent} event - The incoming native dialog or pane state.
         */
        (event) => {
          const closing = event.newState === 'closed';
          cancelExit();
          // Native focus return can precede the queued close or toggle event.
          if (closing) setExpanded(false);
          dialog.inert = closing;
        },
        { signal },
      );

      trigger.addEventListener(
        'click',
        /**
         * Toggles the dialog and directs focus to its first intended action.
         */
        () => {
          if (isOpen()) {
            dismiss();
            return;
          }

          if (modal) dialog.showModal();
          else dialog.showPopover();
          setExpanded(isOpen());
          // Honor the author's autofocus target before using the Close control.
          const initialFocus = [...dialog.getElementsByTagName('*')].find(
            /**
             * Detects a descendant designated as the initial focus target.
             *
             * @param {Element} element - Candidate found within the open dialog.
             * @returns {boolean} Whether the element opts into autofocus.
             */
            (element) => element.hasAttribute('autofocus'),
          );
          (initialFocus ?? close).focus();
        },
        { signal },
      );

      close.addEventListener('click', dismiss, { signal });

      if (!modal) {
        /**
         * Dismisses an open pane even when focus has moved elsewhere on the page.
         *
         * @param {KeyboardEvent} event - Key pressed in the document.
         */
        const closePaneOnEscape = (event) => {
          if (event.defaultPrevented || event.key !== 'Escape' || !isOpen())
            return;
          const owner = owningDialog(event.target);
          // Other dialogs own their Escape key. From the page, dismiss the most
          // recently opened pane first if several are in the top layer.
          if ((owner ?? [...openPanes].at(-1)) !== dialog) return;
          event.preventDefault();
          dismiss();
        };
        dialog.ownerDocument.addEventListener('keydown', closePaneOnEscape, {
          signal,
        });
        dialog.ownerDocument.addEventListener(
          'click',
          /**
           * Dismisses the frontmost pane before an outside pointer click reaches the page.
           *
           * @param {MouseEvent} event - The click dispatched in the document.
           */
          (event) => {
            if (
              event.defaultPrevented ||
              event.detail === 0 ||
              !isOpen() ||
              [...openPanes].at(-1) !== dialog
            )
              return;
            const owner = owningDialog(event.target);
            if (owner === dialog) {
              if (!isBackdropClick(event, dialog)) return;
            } else if (
              owner &&
              !openPanes.has(owner) &&
              !owner.contains(dialog)
            ) {
              // A separate or nested dialog handles clicks on its own surface.
              return;
            }
            // The popover backdrop does not receive pointer events. Consume the
            // click before it reaches the page or another pane listener.
            event.preventDefault();
            event.stopImmediatePropagation();
            dismiss();
          },
          { capture: true, signal },
        );
      } else if (!('closedBy' in HTMLDialogElement.prototype)) {
        dialog.addEventListener(
          'click',
          /**
           * Supplies light dismiss where the browser lacks the closedby attribute.
           *
           * @param {MouseEvent} event - Click whose coordinates distinguish the backdrop.
           */
          (event) => {
            if (dialog.open && isBackdropClick(event, dialog)) dismiss();
          },
          { signal },
        );
      }

      dialog.addEventListener(
        modal ? 'close' : 'toggle',
        /** Synchronizes native popup changes and supplies a focus return fallback. */
        () => {
          // A queued close or toggle can arrive after the user has reopened it.
          const expanded = isOpen();
          setExpanded(expanded);
          if (expanded) return;
          finishExit();
          // A pointer click does not always focus the trigger before the dialog
          // opens. Keep the browser's restored focus when it has found a target.
          const { activeElement, body } = dialog.ownerDocument;
          if (activeElement === body || dialog.contains(activeElement))
            trigger.focus({ preventScroll: true });
        },
        { signal },
      );

      cleanupByInstance.set(
        wrapper,
        /** Restores the inline fallback after disconnecting the instance's listeners. */
        () => {
          // Disarm focus restoration before closing on unload.
          controller.abort();
          cancelExit();
          if (modal) {
            if (dialog.open) dialog.close();
          } else {
            if (isOpen()) dialog.hidePopover();
            dialog.removeAttribute('popover');
            openPanes.delete(dialog);
          }
          dialog.inert = false;
          dialog.open = true;
          close.hidden = true;
          trigger.hidden = true;
          trigger.setAttribute('aria-expanded', 'false');
          trigger.setAttribute('aria-controls', dialog.id);
          delete wrapper.dataset.offcanvasReady;
        },
      );
    }

    return {
      /**
       * Uses the emulsify-offcanvas once() key to share initialization across
       * initial rendering and AJAX attachment.
       *
       * @param {Document|DocumentFragment|Element} context - Region whose instances need enhancement.
       */
      attach(context) {
        once(behaviorId, instancesIn(context)).forEach(enhance);
      },

      /**
       * Restores wrappers on unload and releases their once() markers.
       *
       * @param {Document|DocumentFragment|Element} context - Region being removed.
       * @param {object} settings - Drupal settings supplied by the lifecycle hook.
       * @param {string} reason - Drupal lifecycle reason for detaching.
       */
      detach(context, settings, reason) {
        if (reason !== 'unload') return;

        once.remove(behaviorId, instancesIn(context)).forEach(
          /**
           * Releases cleanup state after restoring the wrapper.
           *
           * @param {Element} wrapper - Previously enhanced instance in the removed region.
           */
          (wrapper) => {
            cleanupByInstance.get(wrapper)?.();
            cleanupByInstance.delete(wrapper);
          },
        );
      },
    };
  })();
