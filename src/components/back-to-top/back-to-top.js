/**
 * @file Drupal.behaviors.emulsifyBackToTop enhances .js-back-to-top links with
 * the emulsify-back-to-top once key. A temporary data-back-to-top-smooth
 * attribute on the document root enables smooth fragment navigation. Where CSS
 * scroll-state is unavailable, an observer controls data-back-to-top-visible.
 * Returning to the start while focused moves focus to the fragment target
 * before hiding the link. Unload removes the listener and any observer.
 */

/** Registers scroll enhancement and the visibility observer fallback. */
(function registerBackToTop() {
  const { Drupal, once } = window;
  if (!Drupal?.behaviors || !once) return;

  const selector = '.js-back-to-top';
  const onceKey = 'emulsify-back-to-top';
  const observers = new WeakMap();
  const scrollRestorations = new WeakMap();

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
   * Smooths an ordinary activation while leaving the browser's fragment action
   * in control of the URL and focus.
   *
   * @param {MouseEvent} event - Link activation, including keyboard clicks.
   */
  function enableSmoothJump(event) {
    const link = event.currentTarget;
    const document = link.ownerDocument;
    const window = document.defaultView;
    const target = link.getAttribute('target');
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      link.hasAttribute('download') ||
      (target && target.toLowerCase() !== '_self') ||
      !link.getAttribute('href')?.startsWith('#') ||
      !window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches
    )
      return;

    const root = document.documentElement;
    if (root.hasAttribute('data-back-to-top-smooth')) return;
    root.setAttribute('data-back-to-top-smooth', '');

    /** Returns scrolling to the page's own behavior after the jump starts. */
    function restore() {
      window.removeEventListener('scroll', restore);
      window.clearTimeout(timeout);
      root.removeAttribute('data-back-to-top-smooth');
      scrollRestorations.delete(link);
    }
    window.addEventListener('scroll', restore, { once: true });
    // Firefox can defer a pointer-activated jump beyond the next frame.
    const timeout = window.setTimeout(restore, 100);
    scrollRestorations.set(link, restore);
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
     * Enhances each link and observes it in browsers that need the fallback.
     *
     * @param {Document|DocumentFragment|Element} context - Root of the attachment.
     */
    attach(context) {
      const window = (context.ownerDocument ?? context).defaultView;
      const needsObserver =
        !window.CSS?.supports('container-type', 'scroll-state') &&
        window.IntersectionObserver;
      for (const link of once(onceKey, linksIn(context))) {
        link.addEventListener('click', enableSmoothJump);
        if (needsObserver) observeLink(link);
      }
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
        link.removeEventListener('click', enableSmoothJump);
        scrollRestorations.get(link)?.();
        if (!observers.has(link)) continue;
        const { observer, sentinel } = observers.get(link);
        observer.disconnect();
        sentinel.remove();
        delete link.dataset.backToTopVisible;
        observers.delete(link);
      }
    },
  };
})();
