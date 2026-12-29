/**
 * @file Applies a Storybook-only name to real Container scopes.
 */

import { roleProperties } from './colorway-preview.js';

/**
 * The installed Twig macro deliberately rejects unknown names. Keep it that
 * way in published templates and apply the preview to Canvas and Docs only.
 * @param {object} preview - Validated name and roles for both schemes.
 * @param {string} preview.name - The registered slug.
 * @param {object} preview.roles - The two sets of color values.
 * @param {string} [pageVariation] - Override locked example pages only.
 * @returns {Function} Stop watching and restore any still-mounted Containers.
 */
export function paintPreview({ name, roles }, pageVariation) {
  const style = document.createElement('style');
  style.dataset.emulsifyColorwayPreview = name;
  document.head.dataset.emulsifyColorwayPreview = name;
  document.head.insertBefore(
    style,
    document.head.querySelector('style[data-emulsify-settings]'),
  );
  for (const variation of ['light', 'dark']) {
    const selector = `[data-component-colorway="${name} ${variation}"]`;
    const index = style.sheet.insertRule(selector + ' {}');
    const rule = style.sheet.cssRules[index].style;
    rule.setProperty('--clr-scheme', variation);
    rule.setProperty(
      '--clr-inverse-scheme',
      variation === 'light' ? 'dark' : 'light',
    );
    for (const [key, value] of Object.entries(roleProperties(roles, variation)))
      rule.setProperty(key, value);
  }

  const originals = new WeakMap();
  const scope = '[data-component-colorway]';

  /** Keep gradients dark and leave the two editors' own specimens alone. */
  function apply() {
    for (const node of document.querySelectorAll(scope)) {
      if (
        originals.has(node) ||
        node.closest('.js-colorway-builder, .js-skin-settings')
      )
        continue;
      const original = node.dataset.componentColorway;
      originals.set(node, original);
      const variation = node.hasAttribute('data-component-gradient')
        ? 'dark'
        : (pageVariation ?? original.split(' ').at(-1));
      node.dataset.componentColorway = name + ' ' + variation;
    }
  }

  // Twig can replace the story after a control change, or add sections later.
  const observer = new MutationObserver(apply);
  observer.observe(document.body, { childList: true, subtree: true });
  apply();

  /** Restore the story's own selections on a toolbar switch or removal. */
  return () => {
    observer.disconnect();
    for (const node of document.querySelectorAll(scope))
      if (originals.has(node))
        node.dataset.componentColorway = originals.get(node);
    style.remove();
    document.head.removeAttribute('data-emulsify-colorway-preview');
  };
}
