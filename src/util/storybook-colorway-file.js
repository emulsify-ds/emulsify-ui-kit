/**
 * @file Exports Colorway Builder settings and restores them across previews.
 */

import { normalizeColorwayOverlay } from '../tokens/colorway-input.mjs';
import {
  buildColorwayDeclarations,
  normalizeColorwaySettings,
} from './colorway-builder-state.js';
import {
  parseThemeFile,
  writeThemeFile,
  writeThemeRules,
} from './theme-file.js';
import {
  hasColorwayTopologyChange,
  colorwayCss,
  colorwayOverlay,
} from './colorway-builder-mappings.js';

const builderVersion = 1;
const draftSettings = new WeakMap();
const appliedSettings = new WeakMap();
export const customColorwayChange = 'emulsify:custom-colorway-change';

/**
 * Writes the builder's CSS delta in the portable theme file format.
 * @param {object} settings - Builder control values.
 * @param {object} tokens - Generated Base tokens.
 * @param {string} version - Installed UI Kit version.
 * @param {object} [options] - CSS export mode.
 * @param {boolean} [options.preview] - Preview compatible settings on installed colorways.
 * @returns {string} Exported theme CSS or ephemeral preview rules.
 */
export function exportBuilderCss(
  settings,
  tokens,
  version,
  { preview = false } = {},
) {
  const canonical = normalizeColorwaySettings(settings, tokens);
  const themes = colorwayCss(canonical, tokens);
  const root = buildColorwayDeclarations(canonical, tokens);
  if (preview) return writeThemeRules({ root, themes });
  if (hasColorwayTopologyChange(canonical, tokens)) {
    throw new Error(
      'Export the token overlay and rebuild to apply added, renamed, or removed Container Colorways.',
    );
  }
  const css = writeThemeFile(
    { name: canonical.name, version, root, themes },
    tokens,
  );
  // The comment can contain a literal slash in a string without closing early.
  const metadata = JSON.stringify({
    version: builderVersion,
    ...canonical,
  }).replaceAll('*/', '*\\u002f');
  const end = css.indexOf('\n');
  return `${css.slice(0, end)}\n/* emulsify-colorway-builder: ${metadata} */${css.slice(end)}`;
}

/**
 * Writes the same builder delta as an installed theme's DTCG overlay.
 * @param {object} settings - Builder control values.
 * @param {object} tokens - Generated Base tokens.
 * @returns {string} Project overlay with serialized builder settings.
 */
export function exportBuilderOverlay(settings, tokens) {
  const canonical = normalizeColorwaySettings(settings, tokens);
  const declarations = buildColorwayDeclarations(canonical, tokens);
  const overlay = {};
  for (const [name, value] of Object.entries(declarations).sort()) {
    const [key, step] = name.slice('--pal-'.length).split(/-(?=\d+$)/u);
    const palette = (overlay.palette ??= {});
    const group = step ? (palette[key] ??= {}) : palette;
    group[step ?? key] = { $value: value, $type: 'color' };
  }
  const mappings = canonical.colorways && colorwayOverlay(canonical, tokens);
  if (mappings && Object.keys(mappings.colorways).length) {
    overlay.colorways = mappings.colorways;
  }
  overlay.$extensions = {
    'org.emulsify': {
      ...(mappings && {
        colorways: mappings.colorwayNames,
        defaultColorway: mappings.defaultColorway,
      }),
      builder: { version: builderVersion, ...canonical },
    },
  };
  return `${JSON.stringify(overlay, null, 2)}\n`;
}

/**
 * Convert the Builder's own metadata in the parsed input. Leave the exported
 * declarations intact so even a migrated overlay must match the saved edits.
 * @param {object} metadata - Newly parsed builder settings and format version.
 * @param {object} tokens - Generated Base tokens.
 * @param {Function} [onNotice] - Report a converted draft.
 * @returns {object} Validated builder settings.
 */
function readMetadata(metadata, tokens, onNotice) {
  if (metadata?.version !== builderVersion) {
    throw new Error(
      'Choose a CSS file or token overlay exported by Colorway Builder with version 1 settings.',
    );
  }
  const legacy = Object.hasOwn(metadata, 'sectionThemes');
  const preset = Object.hasOwn(metadata, 'preset');
  const skin = Object.hasOwn(metadata, 'spacingScale');
  if (skin) {
    // Early drafts stored settings that have since moved to Skin Settings.
    // Keep unknown tokens for validation rather than silently dropping them.
    for (const { name } of tokens.reference) {
      if (!name.startsWith('--pal-') && !name.startsWith('--clr-')) {
        delete metadata.overrides?.[name];
      }
    }
    delete metadata.spacingScale;
    delete metadata.hooks;
  }
  if (legacy) {
    if (Object.hasOwn(metadata, 'colorways')) {
      throw new Error(
        'Found both sectionThemes and colorways. Keep only colorways.',
      );
    }
    metadata.colorways = metadata.sectionThemes;
    delete metadata.sectionThemes;
  }
  if (preset) {
    if (
      !Object.keys(metadata.seeds ?? {}).length &&
      !Object.keys(metadata.overrides ?? {}).length
    ) {
      throw new Error(
        'Palette presets are retired. Choose an installed Container Colorway or import the actual palette values.',
      );
    }
    delete metadata.preset;
  }
  const settings = { ...metadata };
  delete settings.version;
  const draft = normalizeColorwaySettings(settings, tokens);
  if (skin) {
    onNotice?.(
      'Restored the color settings only. Recreate type, spacing and hook edits in Skin Settings.',
    );
  } else if (preset) {
    onNotice?.(
      'Palette presets are retired. Your saved colors are available as a custom draft.',
    );
  } else if (legacy) {
    onNotice?.('Converted section themes to Container Colorways.');
  }
  return draft;
}

/**
 * Read an overlay or CSS comment as JSON with a recovery hint for invalid input.
 * @param {string} text - JSON text from the imported file.
 * @returns {object} Parsed input for subsequent validation.
 */
function parseExport(text) {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(
      'Invalid JSON. Paste the complete CSS or DTCG file exported by Colorway Builder.',
    );
  }
}

/**
 * Serializes the document independently of object property order.
 * @param {object} value - Parsed theme declarations or overlay.
 * @returns {string} Comparison representation.
 */
function comparable(value) {
  return JSON.stringify(
    value,
    /**
     * Orders nested object properties while preserving array order.
     * @param {string} key - Name of the current property.
     * @param {*} item - Value of the current property.
     * @returns {*} Canonical form of the value.
     */
    (key, item) =>
      item && typeof item === 'object' && !Array.isArray(item)
        ? Object.fromEntries(Object.entries(item).sort())
        : item,
  );
}

/**
 * Imports the settings from an exported CSS theme or DTCG overlay.
 * @param {string} text - Theme file contents.
 * @param {object} tokens - Generated Base tokens.
 * @param {Function} [onNotice] - Report migration details after a successful import.
 * @returns {object} Validated builder settings.
 */
export function importBuilderColorway(text, tokens, onNotice) {
  const source = text.trim();
  const notices = new Set();
  const report = notices.add.bind(notices);
  let settings;
  let actual;
  let expected;
  if (source.startsWith('{')) {
    actual = normalizeColorwayOverlay(parseExport(source), report);
    settings = readMetadata(
      actual.$extensions?.['org.emulsify']?.builder,
      tokens,
      report,
    );
    expected = JSON.parse(exportBuilderOverlay(settings, tokens));
  } else {
    actual = parseThemeFile(source, tokens, { builder: true });
    const comments = [
      ...source.matchAll(
        /^\/\* emulsify-(theme|colorway)-builder: (\{.+\}) \*\/$/gmu,
      ),
    ];
    if (comments.length !== 1) {
      throw new Error(
        'Import a CSS export with one Colorway Builder settings comment.',
      );
    }
    const [, editor, json] = comments[0];
    if (editor === 'theme' || source.includes('[data-component-theme~=')) {
      report(
        'Converted a legacy CSS export. Download a fresh file for current Container selectors.',
      );
    }
    settings = readMetadata(parseExport(json), tokens, report);
    expected = parseThemeFile(
      exportBuilderCss(settings, tokens, actual.version),
      tokens,
    );
  }
  if (comparable(actual) !== comparable(expected)) {
    throw new Error(
      'The theme declarations differ from the saved builder settings. Import an unedited color export with the same installed palette and colorways. Move non-color values to Skin Settings.',
    );
  }
  if (notices.size) onNotice?.([...notices].join(' '));
  return settings;
}

/**
 * Keeps different Storybooks on the same origin from sharing a builder draft.
 * @param {Window} view - Storybook preview window.
 * @param {boolean} [legacy] - Use the storage namespace before the Builder rename.
 * @returns {string} Local storage key for the preview directory.
 */
function storageKey(view, legacy = false) {
  const directory = view.location.pathname.replace(/[^/]*$/u, '');
  return `emulsify:${legacy ? 'theme-builder' : 'colorway-builder'}:${directory}`;
}

/**
 * Validate stored data against the current install before a draft or preview
 * can affect a story. Storage access can fail even when the data is valid.
 * @param {Window} view - Storybook preview window.
 * @param {object} tokens - Generated Base tokens.
 * @param {boolean} preview - Read the tab snapshot instead of the draft.
 * @param {Function} [onNotice] - Report invalid data or a migration.
 * @returns {object|undefined} Validated draft or preview, if available.
 */
function readStoredMetadata(view, tokens, preview, onNotice) {
  const memory = preview ? appliedSettings : draftSettings;
  let value;
  let legacy;
  if (!memory.has(view)) {
    try {
      const storage = preview ? view.sessionStorage : view.localStorage;
      const suffix = preview ? ':preview' : '';
      value = storage.getItem(storageKey(view) + suffix);
      if (value == null) {
        value = storage.getItem(storageKey(view, true) + suffix);
        legacy = true;
      }
      if (value == null) return undefined;
    } catch {
      return undefined;
    }
  }
  try {
    if (memory.has(view)) {
      const current = memory.get(view);
      return current && normalizeColorwaySettings(current, tokens);
    }
    const metadata = JSON.parse(value);
    const skin = metadata?.spacingScale !== undefined;
    const saved = readMetadata(
      metadata,
      tokens,
      legacy && !skin ? undefined : onNotice,
    );
    if (legacy && !skin) {
      onNotice?.(
        `Restored your custom ${preview ? 'preview' : 'draft'}. Use installed Container Colorways instead of retired presets.`,
      );
    }
    return saved;
  } catch (error) {
    onNotice?.(
      `Cannot restore the saved ${preview ? 'preview' : 'draft'}. ${error.message} Import a valid file or start a new draft.`,
    );
    return undefined;
  }
}

/**
 * Reads the preview's current builder draft, including with storage disabled.
 * @param {Window} view - Storybook preview window.
 * @param {object} tokens - Generated Base tokens.
 * @param {Function} [onNotice] - Report invalid data or a migration.
 * @returns {object|undefined} Last valid builder settings, if set.
 */
export function readBuilderSettings(view, tokens, onNotice) {
  return readStoredMetadata(view, tokens, false, onNotice);
}

/**
 * Save the draft independently of the preview applied to the current tab.
 * @param {Window} view - Storybook preview window.
 * @param {object} settings - Builder control values.
 * @param {object} tokens - Generated Base tokens.
 */
export function saveBuilderSettings(view, settings, tokens) {
  const canonical = normalizeColorwaySettings(settings, tokens);
  draftSettings.set(view, canonical);
  try {
    view.localStorage.setItem(
      storageKey(view),
      JSON.stringify({ version: builderVersion, ...canonical }),
    );
  } catch {
    // Keep the draft available in the current preview even without storage.
  }
  view.dispatchEvent(new view.Event(customColorwayChange));
}

/**
 * Read the colorway edits explicitly applied to this Storybook tab.
 * @param {Window} view - Storybook preview window.
 * @param {object} tokens - Generated Base tokens.
 * @param {Function} [onNotice] - Report invalid data or a migration.
 * @returns {object|undefined} Applied settings, if any.
 */
export function readColorwayPreview(view, tokens, onNotice) {
  return readStoredMetadata(view, tokens, true, onNotice);
}

/**
 * Applies or clears a snapshot for this tab without changing the saved draft.
 * @param {Window} view - Storybook preview window.
 * @param {object|undefined} settings - Builder settings, or undefined to clear.
 * @param {object} tokens - Generated Base tokens.
 */
export function setColorwayPreview(view, settings, tokens) {
  const applied = settings && normalizeColorwaySettings(settings, tokens);
  const key = `${storageKey(view)}:preview`;
  appliedSettings.set(view, applied);
  try {
    if (applied) {
      view.sessionStorage.setItem(
        key,
        JSON.stringify({ version: builderVersion, ...applied }),
      );
    } else {
      view.sessionStorage.removeItem(key);
      view.sessionStorage.removeItem(`${storageKey(view, true)}:preview`);
    }
  } catch {
    // The current preview window can still apply and clear the snapshot.
  }
  view.dispatchEvent(new view.Event(customColorwayChange));
}
