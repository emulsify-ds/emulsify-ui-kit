/**
 * @file Enables dismissal and focus recovery in .js-status message groups.
 * Drupal.behaviors uses the emulsify-status-dismiss once key for native
 * .js-status__dismiss buttons inside .js-status__message elements. Dismissing a
 * message hides its content from assistive technology and shifts keyboard
 * focus to a remaining dismiss button or the labelled group.
 */

Drupal.behaviors.emulsifyStatus = (
  /**
   * Create the status behavior with shared selectors for attachment and unload.
   *
   * @returns {object} Drupal hooks for wiring and releasing dismiss buttons.
   */
  () => {
    const dismissSelector = '.js-status__dismiss';
    const exits = new WeakMap();
    const behaviorId = 'emulsify-status-dismiss';

    /**
     * Find dismiss controls in a Drupal attachment or unload context.
     *
     * @param {Document|DocumentFragment|Element} context - Scope of the Drupal lifecycle pass.
     * @returns {HTMLButtonElement[]} Dismiss controls inside or at the context root.
     */
    function buttonsIn(context) {
      const buttons = [...context.querySelectorAll(dismissSelector)];
      // An AJAX lifecycle pass can supply a dismiss control as the context itself.
      if (context.matches?.(dismissSelector)) buttons.unshift(context);
      return buttons;
    }

    /**
     * Hide a status message and restore focus to an available control.
     *
     * @param {MouseEvent} event - Click from the focused or pointer-activated dismiss button.
     */
    function dismissMessage(event) {
      const { currentTarget: button } = event;
      const message = button.closest('.js-status__message');
      const group = message.closest('.js-status');

      if (message.inert || message.hidden) return;
      message.inert = true;
      message.classList.add('is-dismissing');
      const fade = message.getAnimations?.().find(
        /**
         * Identify the exit independently of changes to message content.
         *
         * @param {Animation} effect - An effect on the message.
         * @returns {boolean} Whether this is the opacity transition.
         */
        (effect) => effect.transitionProperty === 'opacity',
      );

      /** Preserve the status group and release the space after the fade. */
      function finish() {
        if (fade && exits.get(message) !== fade) return;
        exits.delete(message);
        message.hidden = true;
        message.inert = false;
        message.classList.remove('is-dismissing');
      }

      if (fade) {
        exits.set(message, fade);
        fade.finished.then(finish, finish);
      } else finish();
      // Skip controls whose messages are already unavailable to keyboard users.
      const next = [...group.querySelectorAll(dismissSelector)].find(
        /**
         * Test whether a dismiss button is available for focus.
         *
         * @param {HTMLButtonElement} control - Candidate dismiss control in the group.
         * @returns {boolean} Whether the button and its message are both visible.
         */
        (control) => {
          const row = control.closest('.js-status__message');
          return !control.hidden && !row?.hidden && !row?.inert;
        },
      );
      (next ?? group).focus();
    }

    return {
      /**
       * Bind native dismiss buttons once per Drupal attachment.
       *
       * @param {Document|DocumentFragment|Element} context - Markup being enhanced.
       */
      attach(context) {
        once(behaviorId, buttonsIn(context)).forEach(
          /**
           * Reveal a keyboard-operable control after its action is installed.
           *
           * @param {HTMLButtonElement} button - Dismiss button to enhance.
           */
          (button) => {
            button.addEventListener('click', dismissMessage);
            button.hidden = false;
          },
        );
      },

      /**
       * Release controls when Drupal unloads their markup.
       *
       * @param {Document|DocumentFragment|Element} context - Markup being detached.
       * @param {object} settings - Settings passed to the Drupal lifecycle hook.
       * @param {string} trigger - Detach reason supplied by Drupal.
       */
      detach(context, settings, trigger) {
        if (trigger !== 'unload') return;

        // Clear the once key so reinserted markup can be enhanced again.
        once.remove(behaviorId, buttonsIn(context)).forEach(
          /**
           * Restore the hidden state of a button whose listener is removed.
           *
           * @param {HTMLButtonElement} button - Previously enhanced dismiss control.
           */
          (button) => {
            const message = button.closest('.js-status__message');
            if (message?.classList.contains('is-dismissing')) {
              exits.delete(message);
              message.classList.remove('is-dismissing');
              message.inert = false;
            }
            button.removeEventListener('click', dismissMessage);
            button.hidden = true;
          },
        );
      },
    };
  }
)();
