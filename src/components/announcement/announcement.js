/**
 * @file Enables dismissal on .js-announcement banners through native buttons.
 * Drupal.behaviors binds .js-announcement__dismiss with the
 * emulsify-announcement-dismiss once key so keyboard and pointer activation
 * both hide the banner and its controls from the document flow.
 */

Drupal.behaviors.emulsifyAnnouncement = {
  /**
   * Enable the dismiss controls in this Drupal attachment context.
   *
   * @param {Document|DocumentFragment|Element} context - Root of the current attachment.
   */
  attach(context) {
    const dismissSelector = '.js-announcement__dismiss';
    const buttons = [...context.querySelectorAll(dismissSelector)];
    // Drupal can pass the button itself when inserting content through AJAX.
    if (context.matches?.(dismissSelector)) buttons.unshift(context);

    once('emulsify-announcement-dismiss', buttons).forEach(
      /**
       * Connect one dismiss button to its containing announcement.
       *
       * @param {HTMLButtonElement} button - Native button that dismisses the banner.
       */
      (button) => {
        const announcement = button.closest('.js-announcement');
        if (!announcement) return;

        // Native click activation also covers Enter and Space on the button.
        button.addEventListener(
          'click',
          /** Hide the dismissed banner along with its focusable descendants. */
          () => {
            announcement.hidden = true;
          },
        );
        // Reveal the control once it has a working action.
        button.hidden = false;
      },
    );
  },
};
