/**
 * @file Drupal.behaviors.emulsifyHero sizes .js-hero with data-hero-height
 * full below the page header. The emulsify-hero once key owns each resize
 * observer. Unload releases it and the offset. Keyboard, focus and ARIA
 * remain with CTA and Video.
 */

/** Register in a private scope alongside Drupal's other classic scripts. */
(function registerHero() {
  const { Drupal, once } = window;
  if (!Drupal?.behaviors || !once) return;

  const selector = '.js-hero';
  const key = 'emulsify-hero';
  const observers = new WeakMap();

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
     * Measure full-height openers when attached.
     *
     * @param {Document|DocumentFragment|Element} context - Updated subtree.
     */
    attach(context) {
      for (const hero of once(key, heroesIn(context))) {
        if (hero.dataset.heroHeight === 'full') fitBelowHeader(hero);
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
    },
  };
})();
