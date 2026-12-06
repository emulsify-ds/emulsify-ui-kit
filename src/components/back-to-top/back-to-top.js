/**
 * @file Drupal.behaviors.emulsifyBackToTop enhances .js-back-to-top links with
 * the emulsify-back-to-top once key where CSS scroll-state is unavailable.
 * The observer controls data-back-to-top-visible. Returning to the start while
 * focused moves focus to the fragment target before hiding the link. Unload
 * detaches the observer, removes the sentinel, and restores the visible link.
 */

/** Registers visibility and focus management for the observer fallback. */
(function registerBackToTop() {
  const { Drupal, once } = window;
  if (!Drupal?.behaviors || !once) return;

  const selector = '.js-back-to-top';
  const onceKey = 'emulsify-back-to-top';
  const observers = new WeakMap();

  /**
   * Finds Back to Top links within a lifecycle update.
   *
   * @param {Document|DocumentFragment|Element} context - Root of the Drupal update.
   * @returns {Element[]|NodeListOf<Element>} Matching links in the context.
   */
  function linksIn(context) {
    const descendants = context.querySelectorAll(selector);
    return context.matches?.(selector)
      ? [context, ...descendants]
      : descendants;
  }

  /**
   * Observes a point at the top of the page and updates the link as it scrolls.
   *
   * @param {HTMLAnchorElement} link - The native fragment link.
   */
  function observeLink(link) {
    const document = link.ownerDocument;
    const window = document.defaultView;
    const sentinel = document.createElement('span');
    sentinel.className = 'back-to-top__sentinel';
    sentinel.setAttribute('aria-hidden', 'true');
    document.body.prepend(sentinel);

    /**
     * Updates visibility and preserves focus when the link goes away.
     *
     * @param {IntersectionObserverEntry[]} entries - Intersection observations.
     */
    function update([{ isIntersecting }]) {
      if (isIntersecting && document.activeElement === link) {
        const target = document.getElementById(
          decodeURIComponent(link.hash.slice(1)),
        );
        target?.focus({ preventScroll: true });
      }
      link.dataset.backToTopVisible = String(!isIntersecting);
    }

    const observer = new window.IntersectionObserver(update);
    observer.observe(sentinel);
    observers.set(link, { observer, sentinel });
  }

  Drupal.behaviors.emulsifyBackToTop = {
    /**
     * Observes each newly attached link in browsers that need the fallback.
     *
     * @param {Document|DocumentFragment|Element} context - Root of the attachment.
     */
    attach(context) {
      const window = (context.ownerDocument ?? context).defaultView;
      if (
        window.CSS?.supports('container-type', 'scroll-state') ||
        !window.IntersectionObserver
      )
        return;
      for (const link of once(onceKey, linksIn(context))) observeLink(link);
    },

    /**
     * Cleans up each observer and its state when a link is removed.
     *
     * @param {Document|DocumentFragment|Element} context - Root being detached.
     * @param {object} settings - Settings supplied by Drupal.
     * @param {string} trigger - Reason for the detach call.
     */
    detach(context, settings, trigger) {
      if (trigger !== 'unload') return;
      for (const link of once.remove(onceKey, linksIn(context))) {
        const { observer, sentinel } = observers.get(link);
        observer.disconnect();
        sentinel.remove();
        delete link.dataset.backToTopVisible;
        observers.delete(link);
      }
    },
  };
})();
