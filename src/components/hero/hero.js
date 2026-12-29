/**
 * @file Drupal.behaviors.emulsifyHero sizes .js-hero with data-hero-height
 * full below the page header. The emulsify-hero once key owns each resize
 * observer. emulsify-hero-pointer tracks .js-hero__action links with
 * data-pointer-light. Unload releases both effects. Keyboard, focus and
 * ARIA remain with CTA and Video.
 */

/** Register the Hero behavior when the platform is ready. */
(function registerHero() {
  const { Drupal, once } = window;
  if (!Drupal?.behaviors || !once) return;

  const selector = '.js-hero';
  const key = 'emulsify-hero';
  const observers = new WeakMap();
  const pointerKey = 'emulsify-hero-pointer';
  const controllers = new WeakMap();

  /**
   * Select opted-in primary actions, including individual AJAX replacements.
   *
   * @param {Document|DocumentFragment|Element} context - Updated subtree.
   * @returns {Element[]} Primary actions with a pointer hook.
   */
  function actionsIn(context) {
    const actions = [...context.querySelectorAll('.js-hero__action')];
    if (context.matches?.('.js-hero__action')) actions.unshift(context);
    return actions;
  }

  /**
   * Includes an AJAX replacement when the section itself is the context.
   *
   * @param {Document|DocumentFragment|Element} context - Updated subtree.
   * @returns {Element[]} Hero sections.
   */
  function heroesIn(context) {
    const heroes = [...context.querySelectorAll(selector)];
    if (context.matches?.(selector)) heroes.unshift(context);
    return heroes;
  }

  /**
   * Reserve the space above the opener, including a wrapping site header.
   * The document position stays constant on scroll and fragment navigation.
   *
   * @param {Element} hero - Full-height section.
   */
  function fitBelowHeader(hero) {
    const view = hero.ownerDocument.defaultView;
    /** Recalculate after the header reflows, even partway down the page. */
    const measure = () => {
      const top = hero.getBoundingClientRect().top + view.scrollY;
      hero.style.setProperty('--local-hero-offset', `${Math.max(0, top)}px`);
    };
    measure();
    // Only observe the header. Watching the resized Hero itself would feed its
    // own height back into the measurement.
    const header = hero.ownerDocument.querySelector('.js-header');
    if (!header || !view.ResizeObserver) return;
    const observer = new view.ResizeObserver(measure);
    observer.observe(header);
    observers.set(hero, observer);
  }

  Drupal.behaviors.emulsifyHero = {
    /**
     * Measure full-height openers and enhance opted-in actions.
     *
     * @param {Document|DocumentFragment|Element} context - Updated subtree.
     */
    attach(context = document) {
      for (const hero of once(key, heroesIn(context))) {
        if (hero.dataset.heroHeight === 'full') fitBelowHeader(hero);
      }
      if (
        import.meta.env?.KIT_NO_POINTER_LIGHT ||
        ['none', 'classic'].includes(document.head.dataset.emulsifySkin)
      )
        return;
      for (const action of actionsIn(context)) {
        if (
          !action.hasAttribute('data-pointer-light') ||
          !once(pointerKey, [action]).length
        )
          continue;
        const controller = new AbortController();
        controllers.set(action, controller);
        import('../../util/pointer-light.js').then(
          /**
           * Ignore an attachment that was unloaded during the import.
           *
           * @param {object} helper - Lazy pointer tracking module.
           */
          (helper) => {
            helper.attachPointerLight(action, controller.signal);
          },
          /** Keep the static hover and allow a later attachment to retry. */
          () => {
            if (!controller.signal.aborted) {
              controllers.delete(action);
              once.remove(pointerKey, [action]);
            }
          },
        );
      }
    },
    /**
     * Release observations before the opener leaves the document.
     *
     * @param {Document|DocumentFragment|Element} context - Removed subtree.
     * @param {object} settings - Drupal settings.
     * @param {string} trigger - Reason for detachment.
     */
    detach(context, settings, trigger) {
      if (trigger !== 'unload') return;
      for (const hero of once.remove(key, heroesIn(context))) {
        observers.get(hero)?.disconnect();
        observers.delete(hero);
        hero.style.removeProperty('--local-hero-offset');
      }
      if (import.meta.env?.KIT_NO_POINTER_LIGHT) return;
      for (const action of once.remove(pointerKey, actionsIn(context))) {
        controllers.get(action)?.abort();
        controllers.delete(action);
      }
    },
  };
})();
