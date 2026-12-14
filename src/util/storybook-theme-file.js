/**
 * @file Exports Theme Builder settings and restores them across previews.
 */

import { normalizeColorwayOverlay } from '../tokens/colorway-input.mjs';
import {
  buildThemeDeclarations,
  normalizeThemeSettings,
} from './theme-builder-state.js';
import {
  parseThemeFile,
  writeThemeFile,
  writeThemeRules,
} from './theme-file.js';
import {
  hasSectionThemeTopologyChange,
  sectionThemeCss,
  sectionThemeOverlay,
} from './theme-builder-section-themes.js';

const builderVersion = 1;
const previewSettings = new WeakMap();
const appliedSettings = new WeakMap();
export const customThemeChange = 'emulsify:custom-theme-change';

/**
 * Writes the builder's CSS delta in the portable theme file format.
 * @param {object} settings - Builder control values.
 * @param {object} tokens - Generated Base tokens.
 * @param {string} version - Installed UI Kit version.
 * @param {object} [options] - CSS export mode.
 * @param {boolean} [options.preview] - Preview compatible settings on installed themes.
 * @returns {string} Exported theme CSS or ephemeral preview rules.
 */
export function exportBuilderCss(
  settings,
  tokens,
  version,
  { preview = false } = {},
) {
  const canonical = normalizeThemeSettings(settings, tokens);
  const themes = sectionThemeCss(canonical, tokens);
  const root = buildThemeDeclarations(canonical, tokens);
  if (preview) return writeThemeRules({ root, themes });
  if (hasSectionThemeTopologyChange(canonical, tokens)) {
    throw new Error(
      'Export the token overlay to apply added, renamed, or removed section themes.',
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
  return `${css.slice(0, end)}\n/* emulsify-theme-builder: ${metadata} */${css.slice(end)}`;
}

/**
 * Writes the same builder delta as an installed theme's DTCG overlay.
 * @param {object} settings - Builder control values.
 * @param {object} tokens - Generated Base tokens.
 * @returns {string} Project overlay with serialized builder settings.
 */
export function exportBuilderOverlay(settings, tokens) {
  const canonical = normalizeThemeSettings(settings, tokens);
  const declarations = buildThemeDeclarations(canonical, tokens);
  const overlay = {};
  for (const [name, value] of Object.entries(declarations).sort()) {
    const [key, step] = name.slice('--pal-'.length).split(/-(?=\d+$)/u);
    const palette = (overlay.palette ??= {});
    const group = step ? (palette[key] ??= {}) : palette;
    group[step ?? key] = { $value: value, $type: 'color' };
  }
  const sectionThemes =
    canonical.sectionThemes && sectionThemeOverlay(canonical, tokens);
  if (sectionThemes && Object.keys(sectionThemes.colorways).length) {
    overlay.colorways = sectionThemes.colorways;
  }
  overlay.$extensions = {
    'org.emulsify': {
      ...(sectionThemes && {
        colorways: sectionThemes.colorwayNames,
        defaultColorway: sectionThemes.defaultColorway,
      }),
      builder: { version: builderVersion, ...canonical },
    },
  };
  return `${JSON.stringify(overlay, null, 2)}\n`;
}

/**
 * Returns embedded settings after checking the builder format and control grammar.
 * @param {object} metadata - Embedded builder settings and format version.
 * @param {object} tokens - Generated Base tokens.
 * @returns {object} Validated builder settings.
 */
function readMetadata(metadata, tokens) {
  if (metadata?.version !== builderVersion) {
    throw new Error(
      'Choose a CSS file or token overlay exported by this Theme Builder.',
    );
  }
  const settings = { ...metadata };
  delete settings.version;
  return normalizeThemeSettings(settings, tokens);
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
 * @returns {object} Validated builder settings.
 */
export function importBuilderTheme(text, tokens) {
  const source = text.trim();
  let settings;
  if (source.startsWith('{')) {
    const sourceOverlay = normalizeColorwayOverlay(JSON.parse(source));
    settings = readMetadata(
      sourceOverlay.$extensions?.['org.emulsify']?.builder,
      tokens,
    );
    if (
      comparable(sourceOverlay) ===
      comparable(JSON.parse(exportBuilderOverlay(settings, tokens)))
    ) {
      return settings;
    }
  } else {
    const theme = parseThemeFile(source, tokens);
    const comment = /^\/\* emulsify-theme-builder: (\{.+\}) \*\/$/mu.exec(
      source,
    );
    settings = readMetadata(
      comment ? JSON.parse(comment[1]) : undefined,
      tokens,
    );
    const expected = parseThemeFile(
      exportBuilderCss(settings, tokens, theme.version),
      tokens,
    );
    if (comparable(theme) === comparable(expected)) {
      return settings;
    }
  }
  throw new Error(
    'The theme declarations differ from the saved builder settings.',
  );
}

/**
 * Keeps different Storybooks on the same origin from sharing a builder draft.
 * @param {Window} view - Storybook preview window.
 * @returns {string} Local storage key for the preview directory.
 */
function storageKey(view) {
  return `emulsify:theme-builder:${view.location.pathname.replace(/[^/]*$/u, '')}`;
}

/**
 * Restore the color portion of a draft saved before Skin Settings was added.
 *
 * @param {string} value - Serialized state from browser storage.
 * @param {object} tokens - Generated Base tokens.
 * @returns {object} Theme settings accepted by the current builder.
 */
function readStoredMetadata(value, tokens) {
  const metadata = JSON.parse(value);
  if (metadata?.spacingScale !== undefined && metadata.overrides) {
    for (const name of Object.keys(metadata.overrides)) {
      if (!name.startsWith('--pal-')) delete metadata.overrides[name];
    }
  }
  return readMetadata(metadata, tokens);
}

/**
 * Reads the preview's current builder draft, including with storage disabled.
 * @param {Window} view - Storybook preview window.
 * @param {object} tokens - Generated Base tokens.
 * @returns {object|undefined} Last valid builder settings, if set.
 */
export function readBuilderSettings(view, tokens) {
  if (previewSettings.has(view)) return previewSettings.get(view);
  try {
    const value = view.localStorage.getItem(storageKey(view));
    return value ? readStoredMetadata(value, tokens) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Saves a draft and asks the decorator to update any active Custom brand.
 * @param {Window} view - Storybook preview window.
 * @param {object} settings - Builder control values.
 * @param {object} tokens - Generated Base tokens.
 */
export function saveBuilderSettings(view, settings, tokens) {
  const canonical = normalizeThemeSettings(settings, tokens);
  previewSettings.set(view, canonical);
  try {
    view.localStorage.setItem(
      storageKey(view),
      JSON.stringify({ version: builderVersion, ...canonical }),
    );
  } catch {
    // Keep the draft available in the current preview even without storage.
  }
  view.dispatchEvent(new view.Event(customThemeChange));
}

/**
 * Reads the theme explicitly applied to this Storybook tab.
 * @param {Window} view - Storybook preview window.
 * @param {object} tokens - Generated Base tokens.
 * @returns {object|undefined} Applied settings, if any.
 */
export function readThemePreview(view, tokens) {
  if (appliedSettings.has(view)) return appliedSettings.get(view);
  try {
    const value = view.sessionStorage.getItem(`${storageKey(view)}:preview`);
    return value ? readStoredMetadata(value, tokens) : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Applies or clears a snapshot for this tab without changing the saved draft.
 * @param {Window} view - Storybook preview window.
 * @param {object|undefined} settings - Builder settings, or undefined to clear.
 * @param {object} tokens - Generated Base tokens.
 */
export function setThemePreview(view, settings, tokens) {
  const applied = settings && normalizeThemeSettings(settings, tokens);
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
    }
  } catch {
    // The current preview window can still apply and clear the theme.
  }
  view.dispatchEvent(new view.Event(customThemeChange));
}
