/**
 * @file Shares the applied skin with Storybook, separately from the editor draft.
 */

import components from '../components/components.json' with { type: 'json' };
import tokens from '../base/tokens/tokens.json' with { type: 'json' };
import { validateSkinFile } from './skin-file.js';
import { writeSkinSettingsFile } from './skin-settings-file.js';

export const skinPreviewChange = 'emulsify:skin-preview';
const context = { tokens, components };

/**
 * Isolate Storybooks served from different directories on the same origin.
 * @returns {string} Key for this tab's snapshot.
 */
function storageKey() {
  return skinPreviewChange + ':' + location.pathname.replace(/[^/]*$/u, '');
}

/**
 * Keep an applied skin across Canvas and Docs frames if storage is blocked.
 * @returns {Window} Same-origin manager or the standalone preview.
 */
function owner() {
  try {
    if (window.parent.location.origin === location.origin) return window.parent;
  } catch {
    // An embedded Storybook can have a cross-origin parent.
  }
  return window;
}

/**
 * Save just the file and the viewer's last explicit choice for this tab.
 * @param {object|null} file - Snapshot, or null on removal.
 * @param {string} [selection] - Installed skin, Structure only or preview.
 */
function save(file, selection = file?.name) {
  const key = storageKey();
  const value = file ? JSON.stringify({ file, selection }) : null;
  try {
    if (value) window.sessionStorage.setItem(key, value);
    else window.sessionStorage.removeItem(key);
    delete owner()[key];
  } catch {
    owner()[key] = value;
  }
}

/**
 * Never let a stale file override an installed skin or inject invalid CSS.
 * @returns {object} The validated snapshot and selection, if still available.
 */
function snapshot() {
  const key = storageKey();
  const host = owner();
  try {
    const value = Object.hasOwn(host, key)
      ? host[key]
      : window.sessionStorage.getItem(key);
    if (value) {
      const { file, selection } = JSON.parse(value);
      return { file: validateSkinFile(file, context), selection };
    }
  } catch {
    // This installation may no longer have the parent or its hooks.
  }
  return {};
}

/**
 * Read the applied snapshot independently of the selected skin.
 * @returns {object|null} Downloadable skin file or null.
 */
export function readSkinPreview() {
  return snapshot().file ?? null;
}

/**
 * Resolve the real stylesheet behind a preview global.
 * @param {string} name - Selected name.
 * @param {object|null} [file] - Current snapshot.
 * @returns {string} Installed parent or unchanged selection.
 */
export function parentSkin(name, file = readSkinPreview()) {
  return file && name === file.name ? file.extends : name;
}

/**
 * Restore a selection only if its stylesheet is available in this build.
 * @param {string} active - Built skin.
 * @param {Set<string>} names - Available stylesheets.
 * @returns {string} Fallback when a Storybook URL has no explicit selection.
 */
export function initialSkin(active, names) {
  const { file, selection } = snapshot();
  return file && names.has(parentSkin(selection, file)) ? selection : active;
}

/**
 * Preserve an explicit choice even if Storybook omits it from the URL.
 * @param {string} name - Selected skin.
 */
export function rememberSkinSelection(name) {
  const file = readSkinPreview();
  if (file) save(file, name);
}

/**
 * Change the starting skin through Storybook's manager and in direct frames.
 * @param {string} name - Installed parent or preview.
 */
export function selectSkin(name) {
  rememberSkinSelection(name);
  window.dispatchEvent(new CustomEvent(skinPreviewChange, { detail: name }));
}

/**
 * Register the snapshot and select it for this tab.
 * @param {object} file - New skin with changed tokens and settings.
 */
export function applySkinPreview(file) {
  save(validateSkinFile(file, context));
  selectSkin(file.name);
}

/** Forget just the tab preview. The builder retains its independent draft. */
export function clearSkinPreview() {
  const { file, selection } = snapshot();
  save(null);
  if (file) selectSkin(parentSkin(selection, file));
}

/**
 * Like the build, emit the full elevation group once Classic supplies a role.
 * An unedited Classic skin keeps each component's existing shadow fallback.
 * @param {string} parent - Starting skin.
 * @param {object} overrides - Flat changes to tokens and settings.
 * @returns {object} Effective changes for a preview or CSS download.
 */
export function previewValues(parent, overrides) {
  const values = { ...overrides };
  if (parent === 'classic') {
    for (const property of Object.keys(values)) {
      if (!property.startsWith('--el-')) continue;
      for (const { name, neutral } of tokens.reference) {
        if (name.startsWith('--el-')) values[name] ??= neutral;
      }
      break;
    }
  }
  return values;
}

/**
 * Repeat hooks on each Container, just as an installed skin would.
 * @param {object} file - Validated preview.
 * @returns {string} Unlayered CSS for the active snapshot.
 */
export function skinPreviewCss(file) {
  return writeSkinSettingsFile(
    {
      skin: file.extends,
      version: file.version,
      root: previewValues(file.extends, { ...file.tokens, ...file.settings }),
    },
    context,
  );
}

/**
 * Core can preview other installed stylesheets only when CSS uses layers.
 * @param {string} active - Built skin.
 * @param {object[]} skins - Installed skins.
 * @param {boolean} unlayered - Whether switching stylesheets is unavailable.
 * @returns {object[]} Selectable skins without the optional tab preview.
 */
export function skinOptions(active, skins, unlayered) {
  const options = [];
  for (const { name, label } of [
    ...skins,
    { name: 'none', label: 'Structure only' },
  ]) {
    if (!unlayered || name === active)
      options.push({ value: name, title: label });
  }
  return options;
}
