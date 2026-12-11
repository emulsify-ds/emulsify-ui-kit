/**
 * @file Exports Theme Builder settings and restores them across previews.
 */

import {
  buildThemeDeclarations,
  normalizeThemeSettings,
} from './theme-builder-state.js';
import { parseThemeFile, writeThemeFile } from './theme-file.js';
import {
  hasSectionThemeTopologyChange,
  sectionThemeCss,
  sectionThemeOverlay,
} from './theme-builder-section-themes.js';

const builderVersion = 1;
const widthKeys = {
  '--content-width': 'default',
  '--content-width-narrow': 'narrow',
  '--content-width-wide': 'wide',
  '--content-width-full': 'full',
};
const groups = [
  ['--ff-', 'font-family', 'fontFamily'],
  ['--fw-', 'font-weight', 'fontWeight'],
  ['--r-', 'radius', 'dimension'],
  ['--bw-', 'border', 'dimension'],
  ['--focus-', 'focus', 'dimension'],
  ['--space-', 'space', 'dimension'],
  ['--mo-', 'motion', 'cubicBezier'],
];
const previewSettings = new WeakMap();
const appliedSettings = new WeakMap();
export const customThemeChange = 'emulsify:custom-theme-change';

/**
 * Maps a builder declaration to the corresponding DTCG group, key, and type.
 * @param {string} name - CSS custom property.
 * @returns {string[]} DTCG path followed by the token type.
 */
function overlayToken(name) {
  const palette = /^--pal-(?:(brand|accent|neutral)-(\d+)|([a-z-]+))$/u.exec(
    name,
  );
  if (palette) {
    const [, ramp, step, role] = palette;
    return ramp ? ['palette', ramp, step, 'color'] : ['palette', role, 'color'];
  }
  if (Object.hasOwn(widthKeys, name)) {
    return ['content-width', widthKeys[name], 'dimension'];
  }
  if (name === '--mo-duration') return ['motion', 'duration', 'duration'];
  const mapping = groups.find(
    /**
     * Finds the token group with the matching CSS prefix.
     * @param {string[]} group - CSS prefix, DTCG group, and token type.
     * @returns {boolean} Whether the group matches this token.
     */
    (group) => name.startsWith(group[0]),
  );
  if (!mapping) throw new Error(`Cannot export the token ${name}.`);
  const [prefix, group, type] = mapping;
  return [group, name.slice(prefix.length), type];
}

/**
 * Writes the builder's CSS delta in the portable theme file format.
 * @param {object} settings - Builder control values.
 * @param {object} tokens - Generated Base tokens.
 * @param {string} version - Installed UI Kit version.
 * @param {object} [options] - CSS export mode.
 * @param {boolean} [options.preview] - Preview compatible settings on installed themes.
 * @returns {string} CSS with serialized builder settings.
 */
export function exportBuilderCss(
  settings,
  tokens,
  version,
  { preview = false } = {},
) {
  const canonical = normalizeThemeSettings(settings, tokens);
  if (!preview && hasSectionThemeTopologyChange(canonical, tokens)) {
    throw new Error(
      'Export the token overlay to apply added, renamed, or removed section themes.',
    );
  }
  const themes = sectionThemeCss(canonical, tokens);
  for (const [name, scopes] of Object.entries(canonical.hooks?.themes ?? {})) {
    if (!Object.hasOwn(tokens.themes, name)) continue;
    if (!Object.hasOwn(themes, name)) themes[name] = {};
    for (const [variation, values] of Object.entries(scopes)) {
      themes[name][variation] = { ...themes[name][variation], ...values };
    }
  }
  const css = writeThemeFile(
    {
      name: canonical.name,
      version,
      root: {
        ...buildThemeDeclarations(canonical, tokens),
        ...canonical.hooks?.root,
      },
      themes,
    },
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
    const path = overlayToken(name);
    const type = path.pop();
    const key = path.pop();
    let group = overlay;
    for (const segment of path) group = group[segment] ??= {};
    const spacing = /^var\(--space-(\d+)\)$/u.exec(value)?.[1];
    group[key] = {
      $value: spacing ? `{space.${spacing}}` : value,
      $type: type,
    };
  }
  const sectionThemes =
    canonical.sectionThemes && sectionThemeOverlay(canonical, tokens);
  if (sectionThemes && Object.keys(sectionThemes.themes).length) {
    overlay.themes = sectionThemes.themes;
  }
  overlay.$extensions = {
    'org.emulsify': {
      ...(canonical.hooks && { hooks: canonical.hooks }),
      ...(sectionThemes && {
        themes: sectionThemes.themeNames,
        defaultTheme: sectionThemes.defaultTheme,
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
    const sourceOverlay = JSON.parse(source);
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
 * Reads the preview's current builder draft, including with storage disabled.
 * @param {Window} view - Storybook preview window.
 * @param {object} tokens - Generated Base tokens.
 * @returns {object|undefined} Last valid builder settings, if set.
 */
export function readBuilderSettings(view, tokens) {
  if (previewSettings.has(view)) return previewSettings.get(view);
  try {
    const value = view.localStorage.getItem(storageKey(view));
    return value ? readMetadata(JSON.parse(value), tokens) : undefined;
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
    return value ? readMetadata(JSON.parse(value), tokens) : undefined;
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
