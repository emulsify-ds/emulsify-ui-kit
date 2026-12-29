/**
 * @file Shares a tab's applied colorway with Storybook, separate from the draft.
 */

import { isColorwayName } from './colorway-recipe.js';
import { installedColorways } from './storybook-colorways.js';

export const previewChange = 'emulsify:colorway-preview';
let fallback;

/**
 * Match the colorway build's regular and inverse properties. Keep token objects
 * intact when the design exports pass aliases instead of resolved colors.
 * @param {object} roles - Light and dark role values.
 * @param {string} variation - Scheme of the selected Container.
 * @returns {object} CSS names mapped to color values or tokens.
 */
export function roleProperties(roles, variation) {
  const inverse = variation === 'light' ? 'dark' : 'light';
  const properties = {
    '--clr-layer': roles[variation]['layer-1'],
    '--clr-field': roles[variation]['field-1'],
  };
  for (const [role, value] of Object.entries(roles[variation]))
    properties[`--clr-${role}`] = value;
  for (const [role, value] of Object.entries(roles[inverse]))
    properties[`--clr-inverse-${role}`] = value;
  return properties;
}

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
