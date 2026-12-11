/**
 * @file Enhances .js-forms__range with a track fill and a visible value, and
 * .js-forms__file with the data-forms-dragging drop highlight. Native controls
 * retain keyboard, focus, and submission behavior. The value copy is hidden
 * from assistive technology. Drupal.behaviors.emulsifyForms uses the
 * emulsify-forms once key and restores the server markup on unload.
 */

Drupal.behaviors.emulsifyForms =
  /**
   * Keeps behavior state local to the Forms component.
   *
   * @returns {object} Drupal attachment and unload handlers.
   */
  (() => {
    const selector = '.js-forms__range, .js-forms__file';
    const onceKey = 'emulsify-forms';
    const controllers = new WeakMap();

    /**
     * Includes the context itself when Drupal replaces an individual input.
     *
     * @param {Document|DocumentFragment|Element} context - Changed page region.
     * @returns {Element[]} Inputs that expose an enhancement hook.
     */
    function inputsIn(context) {
      const inputs = [...context.querySelectorAll(selector)];
      if (context.matches?.(selector)) inputs.unshift(context);
      return inputs;
    }

    /**
     * Displays the native range value beside its control.
     *
     * @param {HTMLInputElement} input - Native range input.
     * @param {AbortSignal} signal - Unload signal for this input.
     */
    function enhanceRange(input, signal) {
      const frame = input.ownerDocument.createElement('span');
      const value = input.ownerDocument.createElement('span');
      const focused = input.ownerDocument.activeElement === input;
      frame.className = 'forms__range';
      value.className = 'forms__range-value';
      value.setAttribute('aria-hidden', 'true');
      input.before(frame);
      frame.append(input, value);
      if (focused) input.focus({ preventScroll: true });

      /** Synchronizes the visible value and the WebKit track fill. */
      function updateValue() {
        const minimum = Number.parseFloat(input.min);
        const maximum = Number.parseFloat(input.max);
        const min = Number.isFinite(minimum) ? minimum : 0;
        const max = Number.isFinite(maximum) ? maximum : 100;
        const fraction =
          max > min ? (input.valueAsNumber - min) / (max - min) : 0;
        const progress = Math.min(100, Math.max(0, fraction * 100));

        frame.style.setProperty('--forms-range-progress', `${progress}%`);
        value.textContent = input.value;
      }

      updateValue();
      input.addEventListener('input', updateValue, { signal });
      input.addEventListener('change', updateValue, { signal });
      input.form?.addEventListener(
        'reset',
        /**
         * Re-reads the value after the browser applies the reset default action.
         *
         * @param {Event} event - Native form reset event.
         */
        (event) => {
          window.setTimeout(
            /** Ignores canceled resets and callbacks after unload. */
            () => {
              if (!event.defaultPrevented && !signal.aborted) updateValue();
            },
            0,
          );
        },
        { signal },
      );
      signal.addEventListener(
        'abort',
        /** Removes the enhanced presentation while leaving the native input in place. */
        () => {
          const focused = input.ownerDocument.activeElement === input;
          frame.replaceWith(input);
          if (focused) input.focus({ preventScroll: true });
        },
        { once: true },
      );
    }

    /**
     * Highlights a file input while a file is dragged over it.
     *
     * @param {HTMLInputElement} input - Native file input.
     * @param {AbortSignal} signal - Unload signal for this input.
     */
    function enhanceFile(input, signal) {
      /**
       * Responds only to file drags and allows the native drop to proceed.
       *
       * @param {DragEvent} event - Drag event on the file input.
       */
      function updateDropState(event) {
        const dragging =
          (event.type === 'dragenter' || event.type === 'dragover') &&
          event.dataTransfer?.types.includes('Files') &&
          input.willValidate;

        input.toggleAttribute('data-forms-dragging', Boolean(dragging));
      }

      for (const type of ['dragenter', 'dragover', 'dragleave', 'drop']) {
        input.addEventListener(type, updateDropState, { signal });
      }

      signal.addEventListener(
        'abort',
        /** Removes a drop highlight still present when the input unloads. */
        () => {
          input.removeAttribute('data-forms-dragging');
        },
        { once: true },
      );
    }

    /**
     * Enhances only the native range and file input types.
     *
     * @param {HTMLInputElement} input - Input selected by the behavior hook.
     */
    function enhance(input) {
      if (input.type !== 'range' && input.type !== 'file') return;

      const controller = new AbortController();
      controllers.set(input, controller);
      if (input.type === 'range') enhanceRange(input, controller.signal);
      else enhanceFile(input, controller.signal);
    }

    return {
      /**
       * Attaches input enhancements once per element.
       *
       * @param {Document|DocumentFragment|Element} context - Region being attached.
       */
      attach(context) {
        once(onceKey, inputsIn(context)).forEach(enhance);
      },

      /**
       * Cleans up input enhancements on unload and permits later reattachment.
       *
       * @param {Document|DocumentFragment|Element} context - Region being detached.
       * @param {object} settings - Drupal behavior settings.
       * @param {string} trigger - Reason Drupal is detaching the region.
       */
      detach(context, settings, trigger) {
        if (trigger !== 'unload') return;
        for (const input of once.remove(onceKey, inputsIn(context))) {
          controllers.get(input)?.abort();
          controllers.delete(input);
        }
      },
    };
  })();
