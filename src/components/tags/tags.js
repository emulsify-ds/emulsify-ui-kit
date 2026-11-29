/**
 * @file Applies validated custom accents to .js-tags__link anchors and labels.
 * Drupal.behaviors.emulsifyTags reads data-tag-custom-color and uses the
 * emulsify-tags-color once key during attachment. Links use native keyboard
 * activation and labels retain their list semantics.
 */

Drupal.behaviors.emulsifyTags = {
  /**
   * Enhance custom-color tags in the current Drupal attachment.
   *
   * @param {Document|DocumentFragment|Element} context - Root of the attachment.
   */
  attach(context) {
    const selector = '.js-tags__link';
    const tags = [...context.querySelectorAll(selector)];
    // A tag introduced by AJAX can be the context root.
    if (context.matches?.(selector)) tags.unshift(context);

    once(
      'emulsify-tags-color',
      tags.filter(
        /**
         * Leave palette-only tags to their stylesheet rules.
         *
         * @param {HTMLElement} tag - Tag anchor or text label.
         * @returns {boolean} Whether the custom color attribute is present.
         */
        (tag) => tag.dataset.tagCustomColor !== undefined,
      ),
    ).forEach(
      /**
       * Render the accent when the browser recognizes the supplied color.
       *
       * @param {HTMLElement} tag - Tag with a supplied custom color.
       */
      (tag) => {
        const color = tag.dataset.tagCustomColor;
        // Keep invalid input from replacing the default accent in the cascade.
        if (CSS.supports('color', color)) {
          tag.style.setProperty('--tags-accent', color);
        }
      },
    );
  },
};
