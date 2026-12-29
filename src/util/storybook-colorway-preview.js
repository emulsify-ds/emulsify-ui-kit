/**
 * @file Shares a tab's applied colorway with Storybook, separate from the draft.
 */

import { isColorwayName } from './colorway-recipe.js';
import { installedColorways } from './storybook-colorways.js';

import { roleProperties } from './colorway-preview.js';

export const previewChange = 'emulsify:colorway-preview';
let fallback;

/**
 * Isolate Storybooks hosted at different paths on the same origin.
 * @returns {string} Session storage key.
 */
function storageKey() {
  return previewChange + ':' + location.pathname.replace(/[^/]*$/u, '');
}

/**
 * Only use a snapshot if the name is still free and its CSS is safe to print.
 * @param {object} preview - Parsed snapshot.
 * @returns {boolean} Whether to offer the preview.
 */
function valid(preview) {
  if (!isColorwayName(preview?.name)) return false;
  for (const item of installedColorways.items)
    if (preview.name === item.value) return false;
  for (const mode of ['light', 'dark']) {
    const values = preview.roles?.[mode];
    if (!values?.body || !values['layer-1'] || !values['field-1']) return false;
    for (const [role, color] of Object.entries(values)) {
      if (!/^[a-z][a-z0-9-]*$/u.test(role) || typeof color !== 'string')
        return false;
      if (
        !/^#[\da-f]{6}$/iu.test(color) &&
        !(role === 'texture' && /^rgb\([\d.% /]+\)$/u.test(color))
      )
        return false;
    }
  }
  return true;
}

/**
 * Resolve the current tab's applied colorway, ignoring retired or corrupt data.
 * @returns {object|null} The snapshot, or null without a preview.
 */
export function readPreview() {
  try {
    const value = fallback ?? window.sessionStorage.getItem(storageKey());
    const preview = JSON.parse(value);
    if (valid(preview)) return preview;
  } catch {
    // Storage can be disabled or contain a stale file.
  }
  return null;
}

/**
 * Persist the snapshot independently of the editor draft.
 * @param {object|null} preview - A snapshot, or null to clear it.
 */
function storePreview(preview) {
  const value = JSON.stringify(preview);
  try {
    if (preview) window.sessionStorage.setItem(storageKey(), value);
    else window.sessionStorage.removeItem(storageKey());
    fallback = undefined;
  } catch {
    fallback = value;
  }
}

/**
 * Remember explicit choices, including the installed default. Storybook omits
 * the default from the URL, so otherwise a reload could reselect a draft.
 * @param {string} name - Choice made in the manager.
 */
export function rememberSelection(name) {
  const preview = readPreview();
  if (!preview) return;
  storePreview({ ...preview, selection: name });
}

/**
 * Restore only choices still present in this install or the tab's preview.
 * @returns {string} Fallback when a URL does not override the selection.
 */
export function initialColorway() {
  const preview = readPreview();
  if (!preview) return installedColorways.selected.value;
  for (const item of installedColorways.items)
    if (preview.selection === item.value) return item.value;
  return preview.name;
}

/**
 * Register and select this colorway in the current Storybook tab.
 * @param {object} preview - A new slug and its resolved light and dark roles.
 */
export function applyPreview(preview) {
  if (!valid(preview)) throw new Error('Choose a new name and valid colors.');
  storePreview({ name: preview.name, roles: preview.roles });
  window.dispatchEvent(new Event(previewChange));
}

/** Stop offering this tab's preview without touching its draft. */
export function clearPreview() {
  storePreview(null);
  window.dispatchEvent(new Event(previewChange));
}

/**
 * Override the roles on existing Container scopes. Container alone owns the
 * scope attributes. New sections and late Docs mounts match the same rules.
 * @param {object} preview - Validated name and roles for both schemes.
 * @param {string} preview.name - The registered slug.
 * @param {object} preview.roles - The two sets of color values.
 * @param {string} [pageVariation] - Override locked example pages only.
 * @returns {Function} Remove the temporary rules.
 */
export function paintPreview({ name, roles }, pageVariation) {
  const style = document.createElement('style');
  style.dataset.emulsifyColorwayPreview = name;
  document.head.dataset.emulsifyColorwayPreview = name;
  document.head.insertBefore(
    style,
    document.head.querySelector('style[data-emulsify-settings]'),
  );
  const scope =
    '[data-component-colorway]:not(.js-skin-settings, .js-colorway-builder, .js-skin-settings *, .js-colorway-builder *)';
  // Preserve locally chosen variations on ordinary stories. A locked page
  // follows the preview variation everywhere except its always-dark gradients.
  const filters = {
    light: '[data-component-colorway~="light"]',
    dark: '[data-component-colorway~="dark"]',
  };
  if (pageVariation === 'light') {
    filters.light = ':not([data-component-gradient])';
    filters.dark = '[data-component-gradient]';
  } else if (pageVariation === 'dark') {
    delete filters.light;
    filters.dark = '';
  }
  for (const [variation, filter] of Object.entries(filters)) {
    const selector = scope + filter;
    const index = style.sheet.insertRule(selector + ' {}');
    const rule = style.sheet.cssRules[index].style;
    rule.setProperty('color-scheme', variation);
    rule.setProperty('--clr-scheme', variation);
    rule.setProperty(
      '--clr-inverse-scheme',
      variation === 'light' ? 'dark' : 'light',
    );
    for (const [key, value] of Object.entries(roleProperties(roles, variation)))
      rule.setProperty(key, value);
  }

  /** Restore the story's own selections on a toolbar switch or removal. */
  return () => {
    style.remove();
    document.head.removeAttribute('data-emulsify-colorway-preview');
  };
}
