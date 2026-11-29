/**
 * @file Tracks when .js-container sections enter the viewport.
 *
 * Drupal.behaviors.containerViewportState uses the container-viewport-state
 * once key and shares an IntersectionObserver across sections. The active
 * class follows current visibility and scrolled records the first entry.
 */

const selector = '.js-container';
const onceId = 'container-viewport-state';
let observer;

/**
 * Collects containers that belong to this Drupal lifecycle update.
 *
 * @param {Document|DocumentFragment|Element} context - Root of the update.
 * @returns {Element[]|NodeListOf<Element>} Matching containers in the context.
 */
function containersIn(context) {
  const descendants = context.querySelectorAll(selector);
  // Include the section itself when an Ajax fragment is one container.
  return context.matches?.(selector) ? [context, ...descendants] : descendants;
}

Drupal.behaviors.containerViewportState = {
  /**
   * Starts viewport observation for newly available containers.
   *
   * @param {Document|DocumentFragment|Element} context - Root to attach.
   */
  attach(context) {
    if (typeof IntersectionObserver === 'undefined') return;

    const containers = once(onceId, containersIn(context));
    if (!containers.length) return;

    // Share the viewport observer across attachments and Ajax updates.
    observer ??= new IntersectionObserver(
      /**
       * Updates section visibility classes when the observer threshold changes.
       *
       * @param {IntersectionObserverEntry[]} entries - Sections with new visibility.
       */
      (entries) => {
        entries.forEach(
          /**
           * Keeps first-entry styling separate from current viewport presence.
           *
           * @param {IntersectionObserverEntry} entry - Visibility of a section.
           * @param {Element} entry.target - Section being observed.
           * @param {boolean} entry.isIntersecting - Whether it intersects the viewport.
           */
          ({ target, isIntersecting }) => {
            target.classList.toggle('active', isIntersecting);
            if (isIntersecting) target.classList.add('scrolled');
          },
        );
      },
      { threshold: 0.1 },
    );
    containers.forEach(
      /**
       * Starts observing one container that claimed its once key.
       *
       * @param {Element} container - Section to observe.
       * @returns {void} The observer records this target for future callbacks.
       */
      (container) => observer.observe(container),
    );
  },

  /**
   * Unobserves removed containers and releases their once keys.
   *
   * @param {Document|DocumentFragment|Element} context - Root being detached.
   * @param {object} settings - Settings supplied by the Drupal lifecycle.
   * @param {string} trigger - Reason for detaching the behavior.
   */
  detach(context, settings, trigger) {
    // A move can keep observing the same section in its new position.
    if (trigger !== 'unload' || !observer) return;

    once.remove(onceId, containersIn(context)).forEach(
      /**
       * Stops tracking one removed section without disturbing other targets.
       *
       * @param {Element} container - Previously observed section.
       */
      (container) => {
        observer.unobserve(container);
      },
    );
  },
};
