/**
 * @file Attaches Emulsify component behaviors on pages without Drupal.
 */

/** Installs the browser fallback and schedules its initial attachment. */
(function installBehaviors() {
  if (window.Drupal?.attachBehaviors) return;

  const drupal = (window.Drupal ??= {});
  drupal.behaviors ??= {};
  window.drupalSettings ??= {};

  /**
   * Calls a lifecycle hook on each registered behavior.
   * @param {'attach'|'detach'} hook - Lifecycle hook to call.
   * @param {...*} args - Context, settings, and any detach trigger.
   */
  function runBehaviors(hook, ...args) {
    for (const behavior of Object.values(drupal.behaviors)) {
      try {
        behavior?.[hook]?.(...args);
      } catch (error) {
        // A broken behavior should leave the rest of the page usable.
        console.error(error);
      }
    }
  }

  /**
   * Enhances the page or a newly inserted subtree.
   * @param {Document|DocumentFragment|Element} [context] - Root to enhance.
   * @param {object} [settings] - Settings passed to each behavior.
   */
  drupal.attachBehaviors = (context, settings) => {
    runBehaviors(
      'attach',
      context ?? document,
      settings ?? window.drupalSettings,
    );
  };

  /**
   * Cleans up behaviors before their content is moved or removed.
   * @param {Document|DocumentFragment|Element} [context] - Root to detach.
   * @param {object} [settings] - Settings passed to each behavior.
   * @param {string} [trigger] - Reason for detaching. Defaults to unload.
   */
  drupal.detachBehaviors ??= (context, settings, trigger) => {
    runBehaviors(
      'detach',
      context ?? document,
      settings ?? window.drupalSettings,
      trigger ?? 'unload',
    );
  };

  if (!window.once) {
    const attribute = 'data-once';
    const whitespace = /[\t\n\f\r ]+/u;

    /**
     * Resolves a selector, an element, or an element collection.
     * @param {string|Element|ArrayLike<Element>|null} target - Elements to inspect.
     * @param {Document|DocumentFragment|Element} [context] - Selector root.
     * @returns {Element[]} Elements as an array.
     */
    function elementsFor(target, context = document) {
      if (target === null) return [];
      if (!target) throw new TypeError('Selector must not be empty');
      if (typeof target === 'string') {
        return Array.from(context.querySelectorAll(target));
      }
      return target instanceof Element ? [target] : Array.from(target);
    }

    /**
     * Selects elements by a once ID and applies the requested marker change.
     * @param {string} id - Once ID.
     * @param {string|Element|ArrayLike<Element>|null} target - Elements to inspect.
     * @param {Document|DocumentFragment|Element|undefined} context - Selector root.
     * @param {'add'|'remove'|'filter'} operation - Marker change to make.
     * @returns {Element[]} Elements matched by the operation.
     */
    function selectOnce(id, target, context, operation) {
      if (typeof id !== 'string')
        throw new TypeError('once ID must be a string');
      if (!id || whitespace.test(id)) {
        throw new RangeError('once ID must not be empty or contain spaces');
      }
      const matches = [];
      for (const element of elementsFor(target, context)) {
        if (!(element instanceof Element)) {
          throw new TypeError('The element must be an instance of Element');
        }
        // Drupal reads and writes the same space-separated set of IDs.
        const ids = new Set(
          (element.getAttribute(attribute) ?? '')
            .split(whitespace)
            .filter(Boolean),
        );
        const marked = ids.has(id);
        if (operation === 'add' ? marked : !marked) continue;
        if (operation === 'add') {
          ids.add(id);
          element.setAttribute(attribute, [...ids].join(' '));
        } else if (operation === 'remove') {
          ids.delete(id);
          if (ids.size) element.setAttribute(attribute, [...ids].join(' '));
          else element.removeAttribute(attribute);
        }
        matches.push(element);
      }
      return matches;
    }

    /**
     * Marks and returns elements that have yet to be processed.
     * @param {string} id - Once ID.
     * @param {string|Element|ArrayLike<Element>|null} target - Elements to mark.
     * @param {Document|DocumentFragment|Element} [context] - Selector root.
     * @returns {Element[]} Newly marked elements.
     */
    function once(id, target, context) {
      return selectOnce(id, target, context, 'add');
    }

    /**
     * Removes an ID so the matching elements can be processed again.
     * @param {string} id - Once ID.
     * @param {string|Element|ArrayLike<Element>|null} target - Elements to clear.
     * @param {Document|DocumentFragment|Element} [context] - Selector root.
     * @returns {Element[]} Elements that had the ID.
     */
    once.remove = (id, target, context) =>
      selectOnce(id, target, context, 'remove');

    /**
     * Selects elements already processed under an ID.
     * @param {string} id - Once ID.
     * @param {string|Element|ArrayLike<Element>|null} target - Elements to inspect.
     * @param {Document|DocumentFragment|Element} [context] - Selector root.
     * @returns {Element[]} Elements that already have the ID.
     */
    once.filter = (id, target, context) =>
      selectOnce(id, target, context, 'filter');

    /**
     * Finds marked descendants, optionally with a specific ID.
     * @param {string} [id] - Once ID to look for.
     * @param {Document|DocumentFragment|Element} [context] - Selector root.
     * @returns {Element[]} Matching descendants.
     */
    once.find = (id, context) =>
      id
        ? once.filter(id, `[${attribute}]`, context)
        : elementsFor(`[${attribute}]`, context);

    window.once = once;
  }

  /**
   * Starts the registered behaviors after the page scripts have loaded.
   */
  function attachDocument() {
    drupal.attachBehaviors(document, window.drupalSettings);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', attachDocument, {
      once: true,
    });
  } else {
    window.setTimeout(attachDocument, 0);
  }
})();
