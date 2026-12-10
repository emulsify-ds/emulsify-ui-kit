/**
 * @file Hides and restores skin layers in the Storybook preview.
 */

const removedRules = [];
let observer;

/**
 * Removes skin blocks while keeping their original rule positions.
 *
 * @param {CSSStyleSheet|CSSGroupingRule} container - Stylesheet or rule group.
 * @param {Set<CSSStyleSheet|CSSGroupingRule>} visited - Containers already read.
 */
function removeSkinRules(container, visited) {
  if (visited.has(container)) return;
  visited.add(container);

  let rules;
  try {
    rules = container.cssRules;
  } catch (error) {
    // A stylesheet may have redirected to a cross-origin URL.
    if (error.name === 'SecurityError') return;
    throw error;
  }

  for (let index = rules.length - 1; index >= 0; index -= 1) {
    const rule = rules[index];
    if (rule instanceof CSSLayerBlockRule && rule.name.endsWith('.skin')) {
      removedRules.push({ container, index, css: rule.cssText });
      container.deleteRule(index);
    } else if (rule instanceof CSSImportRule) {
      removeSkinFromSheet(rule.styleSheet, visited);
    } else if (rule.cssRules) {
      removeSkinRules(rule, visited);
    }
  }
}

/**
 * Checks that a stylesheet can be read from this preview.
 *
 * @param {CSSStyleSheet|null} sheet - A document or imported stylesheet.
 * @param {Set<CSSStyleSheet|CSSGroupingRule>} visited - Containers already read.
 */
function removeSkinFromSheet(sheet, visited) {
  if (
    sheet &&
    (!sheet.href || new URL(sheet.href).origin === location.origin)
  ) {
    removeSkinRules(sheet, visited);
  }
}

/**
 * Clears skin blocks from the stylesheets currently loaded in the preview.
 */
function removePreviewSkin() {
  const visited = new Set();
  for (const sheet of document.styleSheets) removeSkinFromSheet(sheet, visited);
}

/**
 * Applies the selected skin and watches for styles that Vite adds or reloads.
 *
 * @param {string} skin - The current Storybook Skin global.
 */
export function setPreviewSkin(skin) {
  if (skin === 'none') {
    if (observer) return;
    removePreviewSkin();
    observer = new MutationObserver(removePreviewSkin);
    observer.observe(document.head, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    document.head.addEventListener('load', removePreviewSkin, true);
  } else if (observer) {
    observer.disconnect();
    observer = undefined;
    document.head.removeEventListener('load', removePreviewSkin, true);
    // Reverse deletion order to restore adjacent blocks at the original indices.
    for (const { container, index, css } of removedRules.reverse()) {
      container.insertRule(css, index);
    }
    removedRules.length = 0;
  }
}
