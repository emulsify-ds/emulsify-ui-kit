/**
 * @file Enhances each .js-offcanvas with a .js-offcanvas__trigger, a
 * .js-offcanvas__dialog, and a .js-offcanvas__close control. Reads
 * data-offcanvas-type to choose a modal or pane and publishes
 * data-offcanvas-ready for the header. Moves focus into the dialog and lets
 * the browser manage modal keyboard navigation and dismissal. Supplies pane
 * Escape handling, a backdrop click fallback, and trigger focus when the
 * browser leaves focus on the body or in the closed dialog. Drupal.behaviors
 * and once() scope the trigger's ARIA state and cleanup to each instance.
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

    /**
     * Resolves the nearest dialog so nested dialogs handle their own keyboard input.
     *
     * @param {Element|null} element - Target of the delegated keyboard event.
     * @returns {HTMLDialogElement|null} The owning dialog when one exists.
     */
    function owningDialog(element) {
      while (element && element.localName !== 'dialog') {
        element = element.parentElement;
      }
      return element;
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
        !dialog.close ||
        !(modal ? dialog.showModal : dialog.show)
      )
        return;

      const controller = new AbortController();
      const { signal } = controller;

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
      };

      // The server-rendered dialog is inline until native behavior is available.
      dialog.open = false;
      setExpanded(false);
      trigger.hidden = false;
      close.hidden = false;
      wrapper.dataset.offcanvasReady = 'true';

      trigger.addEventListener(
        'click',
        /**
         * Toggles the dialog and directs focus to its first intended action.
         */
        () => {
          if (dialog.open) {
            dialog.close();
            return;
          }

          if (modal) dialog.showModal();
          else dialog.show();
          setExpanded(true);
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

      close.addEventListener(
        'click',
        /**
         * Closes the dialog through its dedicated control.
         *
         * @returns {void} Completion of the native close call.
         */
        () => dialog.close(),
        { signal },
      );

      if (!modal) {
        /**
         * Closes a non-modal pane when focus is inside it or on its trigger.
         *
         * @param {KeyboardEvent} event - Key pressed in the pane or on its trigger.
         */
        const closePaneOnEscape = (event) => {
          if (event.defaultPrevented || event.key !== 'Escape' || !dialog.open)
            return;
          // A nested dialog handles its own Escape key.
          if (
            event.currentTarget === dialog &&
            owningDialog(event.target) !== dialog
          )
            return;
          event.preventDefault();
          dialog.close();
        };
        trigger.addEventListener('keydown', closePaneOnEscape, { signal });
        dialog.addEventListener('keydown', closePaneOnEscape, { signal });
      } else if (!('closedBy' in HTMLDialogElement.prototype)) {
        dialog.addEventListener(
          'click',
          /**
           * Supplies light dismiss where the browser lacks the closedby attribute.
           *
           * @param {MouseEvent} event - Click whose coordinates distinguish the backdrop.
           */
          (event) => {
            // The backdrop and the dialog's own padding both target the dialog.
            if (event.target !== dialog || !dialog.open) return;
            const { left, right, top, bottom } = dialog.getBoundingClientRect();
            const { clientX, clientY } = event;
            if (
              clientX < left ||
              clientX > right ||
              clientY < top ||
              clientY > bottom
            )
              dialog.close();
          },
          { signal },
        );
      }

      dialog.addEventListener(
        'close',
        /** Resets the trigger state and supplies a focus return fallback. */
        () => {
          // A queued close event can arrive after the user has reopened the dialog.
          if (dialog.open) return;
          setExpanded(false);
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
          // Disarm the close listener to keep focus restoration out of unload.
          controller.abort();
          if (dialog.open) dialog.close();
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
