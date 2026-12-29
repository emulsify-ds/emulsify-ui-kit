/**
 * @file Drupal.behaviors.emulsifyTeaser tracks .js-teaser cards with
 * data-pointer-light. The emulsify-teaser-pointer key owns each attachment.
 * Unload cancels pending work. Keyboard, focus and ARIA stay with the link.
 */

const { Drupal, once } = window;
const key = 'emulsify-teaser-pointer';
const controllers = new WeakMap();

/**
 * Include an individual card when it is itself the AJAX context.
 *
 * @param {Element|Document|DocumentFragment} context - Updated subtree.
 * @returns {Element[]} Cards with the behavior hook.
 */
function cardsIn(context) {
  const cards = [...context.querySelectorAll('.js-teaser')];
  if (context.matches?.('.js-teaser')) cards.unshift(context);
  return cards;
}

if (Drupal?.behaviors && once) {
  Drupal.behaviors.emulsifyTeaser = {
    /**
     * Load the optional effect only for a stretched card that requests it.
     *
     * @param {Element|Document|DocumentFragment} context - Updated subtree.
     */
    attach(context = document) {
      if (['none', 'classic'].includes(document.head.dataset.emulsifySkin))
        return;
      for (const card of cardsIn(context)) {
        if (
          !card.hasAttribute('data-pointer-light') ||
          !once(key, [card]).length
        )
          continue;
        const controller = new AbortController();
        controllers.set(card, controller);
        import('../../util/pointer-light.js').then(
          /**
           * Ignore an attachment that was unloaded during the import.
           *
           * @param {object} helper - Lazy pointer tracking module.
           */
          (helper) => {
            helper.attachPointerLight(card, controller.signal);
          },
          /** Keep the static hover and allow a later attachment to retry. */
          () => {
            if (!controller.signal.aborted) {
              controllers.delete(card);
              once.remove(key, [card]);
            }
          },
        );
      }
    },

    /**
     * Release pending imports, pointer listeners and coordinates on unload.
     *
     * @param {Element|Document|DocumentFragment} context - Removed subtree.
     * @param {object} settings - Drupal settings.
     * @param {string} trigger - Reason for detachment.
     */
    detach(context, settings, trigger) {
      if (trigger !== 'unload') return;
      for (const card of once.remove(key, cardsIn(context))) {
        controllers.get(card)?.abort();
        controllers.delete(card);
      }
    },
  };
}
