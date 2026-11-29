/**
 * @file Enhances each .js-offcanvas with a .js-offcanvas__trigger, a
 * .js-offcanvas__dialog, and a .js-offcanvas__close control. Reads
 * data-offcanvas-type to choose a modal or pane and publishes
 * data-offcanvas-ready for the header. Moves focus into the dialog, wraps
 * modal Tab navigation, and restores the trigger on close. Coordinates
 * Escape with native dialog behavior and keeps the trigger's ARIA state
 * synchronized. Drupal.behaviors and once() scope enhancement and unload
 * cleanup to each instance.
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
    const formControls = new Set(['button', 'input', 'select', 'textarea']);
    const defaultTabStops = new Set(['iframe', 'summary']);

    /**
     * Finds controls available to Tab navigation in the open dialog.
     *
     * @param {Element} element - Descendant being checked for keyboard focus.
     * @returns {boolean} Whether the element can participate in the tab sequence.
     */
    function isTabStop(element) {
      const { localName, tabIndex } = element;
      if (tabIndex < 0 || element.disabled) return false;
      if (
        !element.hasAttribute('tabindex') &&
        !element.hasAttribute('contenteditable') &&
        !defaultTabStops.has(localName) &&
        !formControls.has(localName) &&
        !(['a', 'area'].includes(localName) && element.hasAttribute('href')) &&
        !(['audio', 'video'].includes(localName) && element.controls)
      )
        return false;

      for (let parent = element; parent; parent = parent.parentElement) {
        // Hidden or inert regions keep all their descendants out of the tab order.
        if (parent.hidden || parent.inert || parent.hasAttribute('inert'))
          return false;
        if (
          formControls.has(localName) &&
          parent.localName === 'fieldset' &&
          parent.disabled
        ) {
          // A disabled fieldset leaves its first legend's controls available.
          const legend = [...parent.children].find(
            /**
             * Identifies the legend that can exempt a control from group disabling.
             *
             * @param {Element} child - Direct child of the disabled fieldset.
             * @returns {boolean} Whether the child is a legend.
             */
            (child) => child.localName === 'legend',
          );
          if (!legend?.contains(element)) return false;
        }
      }
      // The layout check keeps the fallback available on older browsers.
      return (
        element.checkVisibility?.({ visibilityProperty: true }) ??
        element.getClientRects().length > 0
      );
    }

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
     * Keeps Tab focus within the modal when it reaches either edge.
     *
     * @param {KeyboardEvent} event - Tab key event including its direction.
     * @param {HTMLDialogElement} dialog - Open modal containing the tab sequence.
     */
    function wrapModalTab(event, dialog) {
      // Native modality keeps page controls inert. Wrap the edges before
      // Chrome moves focus from the dialog to its browser chrome.
      const tabbable = [...dialog.getElementsByTagName('*')].filter(isTabStop);
      const first = tabbable[0];
      const last = tabbable.at(-1);
      const from = event.shiftKey ? first : last;
      const to = event.shiftKey ? last : first;
      if (to && dialog.ownerDocument.activeElement === from) {
        event.preventDefault();
        to.focus();
      }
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

          if (modal) {
            dialog.showModal();
            dialog.setAttribute('aria-modal', 'true');
          } else {
            dialog.show();
          }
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

      /**
       * Closes a non-modal pane when focus is inside it or on its trigger.
       *
       * @param {KeyboardEvent} event - Key pressed in the pane or on its trigger.
       */
      const closePaneOnEscape = (event) => {
        if (!modal && event.key === 'Escape' && dialog.open) {
          event.preventDefault();
          dialog.close();
        }
      };
      trigger.addEventListener('keydown', closePaneOnEscape, { signal });
      dialog.addEventListener(
        'keydown',
        /**
         * Handles keyboard events that belong to this dialog.
         *
         * @param {KeyboardEvent} event - Key event bubbling through the dialog.
         */
        (event) => {
          // Keep handled events and events from nested dialogs local to their source.
          if (event.defaultPrevented || owningDialog(event.target) !== dialog)
            return;
          closePaneOnEscape(event);
          if (modal && event.key === 'Tab' && dialog.open)
            wrapModalTab(event, dialog);
        },
        { signal },
      );

      dialog.addEventListener(
        'click',
        /**
         * Closes the modal when the click lands on its backdrop.
         *
         * @param {MouseEvent} event - Click whose coordinates distinguish the backdrop.
         */
        (event) => {
          // A native backdrop click also targets the dialog element.
          if (!modal || event.target !== dialog || !dialog.open) return;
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

      dialog.addEventListener(
        'close',
        /** Resets the closed dialog's ARIA state and returns focus to its trigger. */
        () => {
          // A queued close event can arrive after the user has reopened the dialog.
          if (dialog.open) return;
          dialog.removeAttribute('aria-modal');
          setExpanded(false);
          trigger.focus();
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
          dialog.removeAttribute('aria-modal');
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
