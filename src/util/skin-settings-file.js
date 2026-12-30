/**
 * @file Shares the portable skin settings format between the checker and preview.
 */

import { tokenTypeMatches } from './skin-token-values.js';
import {
  readCustomPropertyBlocks,
  suggestName,
  writeCustomPropertyRule,
} from './theme-file.js';

const header = /^\/\*\s*emulsify-skin-settings:\s*([\s\S]*?)\*\//u;
const property = /^--[a-z][a-z0-9-]*$/u;
const skinSlug = /^[a-z][a-z0-9-]*$/u;
const version = /^\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/u;
const densityToken =
  /^(?:--space-(?:\d+|section)|--content-width(?:-narrow|-wide|-full)?)$/u;
const paintName =
  /-(?:color|background|foreground|backdrop|accent|fill|stroke)(?:-|$)/u;
const geometricName = /-(?:image|position|size|repeat)(?:-|$)/u;
const paintFallback = /^(?:var|color-mix)\(.*\bvar\(\s*--clr-|^var\(\s*--clr-/u;
const assetValue = /\b(?:url|src|image|(?:-webkit-)?image-set)\s*\(/iu;
// Recognize old exports only to discard these pairs during migration.
const retiredLensHooks = new Map([
  ['--glass-lens', 'url(#emulsify-lens)'],
  ['--glass-lens-large', 'url(#emulsify-lens-large)'],
]);
const roleCall = /^var\(\s*(--clr-[a-z0-9-]+)\s*\)$/u;
const mixSpace =
  /^(?:srgb(?:-linear)?|display-p3(?:-linear)?|a98-rgb|prophoto-rgb|rec2020|lab|oklab|xyz(?:-d(?:50|65))?|(?:hsl|hwb|lch|oklch)(?:\s+(?:shorter|longer|increasing|decreasing)\s+hue)?)$/iu;
const localScope = ':where([data-component-colorway])';
const legacyDraft = 'emulsify-skin-settings-draft';
const memoryKey = Symbol.for('emulsify.skin-settings');

export const skinSettingsChange = 'emulsify:skin-settings-change';

/**
 * Reports whether a metadata value can contain named settings.
 * @param {*} value - Proposed metadata or settings object.
 * @returns {boolean} Whether the value is a non-array object.
 */
function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Accepts documented hook names outside the kit's reserved colour namespaces.
 * @param {*} name - Name from a component index or skin package.
 * @returns {boolean} Whether it can name an editable hook.
 */
function publicHookName(name) {
  return (
    typeof name === 'string' &&
    property.test(name) &&
    !/^--(?:pal|clr|local)-/u.test(name)
  );
}

/**
 * Finds permitted token and hook names in the current installation.
 * @param {object} context - Generated token and component indexes.
 * @param {object} context.tokens - Token reference and installed skins.
 * @param {object} [context.components] - Component and layout index.
 * @returns {Map<string, string|null>} Names mapped to their required type, if any.
 */
export function allowedProperties({ tokens, components }) {
  const names = new Map();
  for (const { name, tier, type } of tokens.reference) {
    if (property.test(name) && (tier === 'skin' || densityToken.test(name)))
      names.set(name, tier === 'skin' ? type : null);
  }
  // Content widths are foundation settings even when Layout is not installed.
  for (const name of [
    '--content-width',
    '--content-width-narrow',
    '--content-width-wide',
    '--content-width-full',
  ])
    names.set(name, null);

  for (const entry of [
    ...(components?.components ?? []),
    ...(components?.layouts ?? []),
  ]) {
    for (const [name, fallback] of Object.entries(
      entry.styling?.customProperties ?? {},
    )) {
      if (!publicHookName(name)) continue;
      let takesColor =
        names.get(name) === 'color' ||
        (paintName.test(name) && !geometricName.test(name));
      for (const value of [fallback].flat()) {
        if (typeof value === 'string' && paintFallback.test(value))
          takesColor = true;
      }
      names.set(name, names.get(name) ?? (takesColor ? 'color' : null));
    }
  }
  for (const { hooks = [] } of Object.values(tokens.skins ?? {})) {
    for (const hook of hooks) {
      const { name, type } =
        typeof hook === 'string' ? { name: hook } : (hook ?? {});
      if (!publicHookName(name)) continue;
      const takesColor = type
        ? type === 'color'
        : paintName.test(name) && !geometricName.test(name);
      names.set(name, names.get(name) ?? (takesColor ? 'color' : null));
    }
  }
  return names;
}

/**
 * Validates a direct role reference or a colour mix with roles and neutral inks.
 * @param {string} value - Proposed colour hook value.
 * @param {Set<string>} roles - Installed colour role names.
 * @returns {boolean} Whether the value stays independent of the palette.
 */
function usesRoles(value, roles) {
  if (roles.has(value.match(roleCall)?.[1])) return true;
  const mix = /^color-mix\(\s*in\s+([^,]+),\s*([^,]+),\s*([^,]+)\s*\)$/iu.exec(
    value,
  );
  if (!mix || !mixSpace.test(mix[1].trim())) return false;

  let hasRole = false;
  let hasWeight = false;
  for (const stop of mix.slice(2)) {
    const [, ink, weight] =
      /^(.*?)(?:\s+((?:\d+\.?\d*|\.\d+)%)\s*)?$/u.exec(stop.trim()) ?? [];
    if (!ink || (weight && Number.parseFloat(weight) > 100)) return false;
    if (!weight || Number.parseFloat(weight) > 0) hasWeight = true;
    if (roles.has(ink.match(roleCall)?.[1])) hasRole = true;
    else if (!/^(?:transparent|currentColor)$/iu.test(ink)) return false;
  }
  return hasRole && hasWeight;
}

/**
 * Role references resolve where the hook is declared. Rebind only those hooks
 * when a Container switches to a different set of roles.
 * @param {object} root - Portable overrides.
 * @returns {object} Overrides that depend on the local colorway.
 */
function localHooks(root) {
  const local = {};
  for (const [name, value] of Object.entries(root)) {
    if (/var\(\s*--clr-/u.test(value)) local[name] = value;
  }
  return local;
}

/**
 * Remove retired hooks from old CSS and saved controls without accepting new URLs.
 * @param {object} root - Parsed root declarations.
 * @param {object} overrides - Optional controls from the metadata comment.
 * @param {boolean} migrate - Whether this read can convert old settings.
 * @returns {string} Conversion notices, or an empty string when nothing changed.
 */
function retireHooks(root, overrides, migrate) {
  const notices = new Set();
  for (const values of [root, overrides]) {
    if (!isRecord(values)) continue;
    for (const [name, value] of Object.entries(values)) {
      if (name === '--banner-media-radius') {
        if (!migrate || typeof value !== 'string' || assetValue.test(value))
          throw new Error(
            `Remove ${name}. Banner Color Block has square corners.`,
          );
        notices.add(
          'Removed --banner-media-radius. Banner Color Block has square corners.',
        );
      } else if (retiredLensHooks.has(name)) {
        if (!migrate || value !== retiredLensHooks.get(name))
          throw new Error(
            `Remove ${name}. Air applies edge refraction automatically.`,
          );
        notices.add(
          'Removed obsolete glass hooks. Air applies edge refraction automatically.',
        );
      } else continue;
      delete values[name];
    }
  }
  return [...notices].join(' ');
}

/**
 * Reads a portable skin settings file and validates its declarations.
 * @param {string} css - Skin settings CSS with its metadata comment.
 * @param {object} context - Generated indexes for allowed declarations.
 * @param {object} context.tokens - Token reference and installed skins.
 * @param {object} [context.components] - Component and layout index.
 * @param {object} [options] - Import options.
 * @param {boolean} [options.migrate] - Drop retired hooks when restoring older edits.
 * @returns {object} Skin, kit version, tool state, root declarations and any conversion notice.
 */
export function parseSkinSettingsFile(
  css,
  { tokens, components },
  { migrate = false } = {},
) {
  const source = css.trimStart();
  const match = source.match(header);
  if (!match) throw new Error('Expected an emulsify-skin-settings header.');
  let metadata;
  try {
    metadata = JSON.parse(match[1]);
  } catch {
    throw new Error('The emulsify-skin-settings header must contain JSON.');
  }
  if (
    !isRecord(metadata) ||
    typeof metadata.skin !== 'string' ||
    !skinSlug.test(metadata.skin) ||
    typeof metadata.version !== 'string' ||
    !version.test(metadata.version) ||
    !isRecord(metadata.settings)
  )
    throw new Error(
      'The skin settings header requires a skin slug, UI Kit version, and settings object.',
    );

  const { root, notice } = readRules(
    source.slice(match[0].length),
    { tokens, components },
    metadata.settings.overrides,
    migrate,
  );
  return {
    skin: metadata.skin,
    version: metadata.version,
    settings: metadata.settings,
    root,
    ...(notice && { notice }),
  };
}

/**
 * Validate the declarations shared by portable CSS and generated skin modules.
 * @param {string} source - Root rule and any local hook rule.
 * @param {object} context - Installed token and component indexes.
 * @param {object} context.tokens - Token reference and installed skins.
 * @param {object} [context.components] - Component and layout index.
 * @param {object} [overrides] - Stored controls from a portable file.
 * @param {boolean} [migrate] - Whether a legacy import can drop retired hooks.
 * @returns {object} Valid declarations and any migration notice.
 */
function readRules(source, { tokens, components }, overrides, migrate) {
  const names = allowedProperties({ tokens, components });
  const roles = new Set();
  for (const { name, tier } of tokens.reference) {
    if (
      tier === 'role' &&
      name.startsWith('--clr-') &&
      !name.endsWith('-scheme')
    )
      roles.add(name);
  }
  const rules = readCustomPropertyBlocks(source, true);
  if (rules.length === 0)
    throw new Error('The skin settings file requires a :root rule.');
  const root = {};
  // Earlier files contain only :root. The optional final rule is a repeat
  // of the role-dependent declarations, never an independent override.
  const local = rules.at(-1)[0] === localScope && rules.pop()[1];
  for (const [selector, declarations] of rules) {
    if (selector !== ':root')
      throw new Error(
        `Unsupported skin settings selector: ${selector}. Use :root.`,
      );
    for (const [name, value] of Object.entries(declarations)) {
      if (Object.hasOwn(root, name))
        throw new Error(`Duplicate declaration for ${name}.`);
      root[name] = value;
    }
  }
  const notice = retireHooks(root, overrides, migrate);
  for (const [name, value] of Object.entries(root)) {
    if (!names.has(name)) {
      throw new Error(
        `Unknown skin token or hook ${name}.${suggestName(name, names.keys())}`,
      );
    }
    if (assetValue.test(value))
      throw new Error(`${name} requires a CSS value without asset URLs.`);
    const type = names.get(name);
    if (type === 'color' && !usesRoles(value, roles)) {
      throw new Error(
        `${name} requires a colour role, or a color-mix() with roles, transparent, or currentColor.`,
      );
    }
    if (type && type !== 'color' && !tokenTypeMatches(type, value)) {
      throw new Error(`${name} requires a valid ${type} value.`);
    }
  }
  if (local) {
    const expected = localHooks(root);
    if (
      !Object.keys(local).length ||
      writeCustomPropertyRule(localScope, local) !==
        writeCustomPropertyRule(localScope, expected)
    )
      throw new Error(
        'Container hooks must repeat exactly the role-based declarations from :root.',
      );
  }
  return { root, notice };
}

/**
 * Write role-dependent properties again where a Container selects its colors.
 * @param {object} root - Custom properties from the skin or a portable file.
 * @returns {string} Stylesheet without metadata or a surrounding layer.
 */
function writeRules(root) {
  const rules = [writeCustomPropertyRule(':root', root)];
  const local = localHooks(root);
  if (Object.keys(local).length)
    rules.push(writeCustomPropertyRule(localScope, local));
  return rules.join('\n\n');
}

/**
 * Validate skin.json settings before embedding them in generated Sass.
 * @param {object} settings - Spacing, widths, and public hooks.
 * @param {object} context - Installed token and component indexes.
 * @returns {string} Rules to emit after the skin's token definitions.
 */
export function skinPackageRules(settings, context) {
  if (!isRecord(settings))
    throw new Error('Skin settings must be a custom property map.');
  if (!Object.keys(settings).length) return '';
  const css = writeRules(settings);
  if (css.includes('#{'))
    throw new Error('Skin settings cannot contain Sass interpolation.');
  readRules(css, context);
  for (const { name, tier } of context.tokens.reference) {
    if (tier === 'skin' && Object.hasOwn(settings, name))
      throw new Error(
        `Put ${name} in the skin's token files instead of settings.`,
      );
  }
  return css;
}

/**
 * Writes the same validated settings CSS the checker and importer accept.
 * @param {object} draft - File metadata and root overrides.
 * @param {string} draft.skin - Skin slug the file was made for.
 * @param {string} draft.version - UI Kit version.
 * @param {object} [draft.settings] - Tool state for re-import.
 * @param {object} [draft.root] - Unlayered custom property declarations.
 * @param {object} context - Token and component indexes for validation.
 * @returns {string} Portable settings CSS.
 */
export function writeSkinSettingsFile(
  { skin, version: kitVersion, settings = {}, root = {} },
  context,
) {
  const json = JSON.stringify({
    skin,
    version: kitVersion,
    settings,
  }).replaceAll('*/', '*\\u002f');
  const css = `/* emulsify-skin-settings: ${json} */\n\n${writeRules(root)}\n`;
  parseSkinSettingsFile(css, context);
  return css;
}

/**
 * Scope both stores by Storybook directory and skin. Drafts outlive a tab,
 * whereas only a deliberate Apply writes a tab's snapshot.
 * @param {Window} view - Storybook preview.
 * @param {string} skin - Installed skin.
 * @param {boolean} applied - Whether to address the applied snapshot.
 * @returns {string} Storage key.
 */
function settingsKey(view, skin, applied) {
  const directory = view.location.pathname.replace(/[^/]*$/u, '');
  return `emulsify:skin-settings:${directory}:${skin}:${applied ? 'preview' : 'draft'}`;
}

/**
 * If storage is blocked, a same-origin manager can still retain overrides
 * while it replaces the Canvas or Docs iframe. A standalone preview owns its own.
 * @param {Window} view - Storybook preview.
 * @returns {Map} In-memory writes, including explicit clears.
 */
function fallback(view) {
  try {
    const owner = view.parent ?? view;
    return (owner[memoryKey] ??= new Map());
  } catch {
    return (view[memoryKey] ??= new Map());
  }
}

/**
 * Read only validated files for this skin. Never activate a legacy draft.
 * @param {Window} view - Storybook preview.
 * @param {object} context - Installed token and component indexes.
 * @param {string} skin - Requested skin.
 * @param {boolean} applied - Read from the tab instead of the local draft.
 * @returns {object|undefined} Validated settings and CSS safe to apply.
 */
function readSettings(view, context, skin, applied) {
  if (skin === 'none' || !Object.hasOwn(context.tokens.skins, skin))
    return undefined;
  const key = settingsKey(view, skin, applied);
  const memory = fallback(view);
  try {
    let css;
    if (memory.has(key)) css = memory.get(key);
    else if (applied) css = view.sessionStorage.getItem(key);
    else
      css =
        view.localStorage.getItem(key) ??
        view.localStorage.getItem(legacyDraft);
    if (css) {
      const file = parseSkinSettingsFile(css, context, { migrate: true });
      if (file.skin === skin) {
        // Storybook applies this text directly. Never replay retired hooks.
        if (file.notice) css = writeSkinSettingsFile(file, context);
        return { ...file, css };
      }
    }
  } catch {
    // Storage may be unavailable or the installed tokens may have changed.
  }
  return undefined;
}

/**
 * Failed writes take precedence over stale stored files until the tab reloads.
 * @param {Window} view - Storybook preview.
 * @param {string} skin - Installed skin.
 * @param {string|null} css - Validated file, or null to clear a snapshot.
 * @param {boolean} applied - Write to the tab instead of the local draft.
 * @returns {boolean} Whether the browser persisted this change.
 */
function storeSettings(view, skin, css, applied) {
  const key = settingsKey(view, skin, applied);
  const memory = fallback(view);
  let persisted = true;
  try {
    const storage = applied ? view.sessionStorage : view.localStorage;
    if (css === null) storage.removeItem(key);
    else storage.setItem(key, css);
    memory.delete(key);
  } catch {
    memory.set(key, css);
    persisted = false;
  }
  if (applied) view.dispatchEvent(new view.Event(skinSettingsChange));
  return persisted;
}

/**
 * Read the last valid draft for this skin.
 * @param {Window} view - Storybook preview.
 * @param {object} context - Installed token and component indexes.
 * @param {string} skin - Skin slug.
 * @returns {object|undefined} Validated settings for this skin.
 */
export function readSkinSettingsDraft(view, context, skin) {
  return readSettings(view, context, skin, false);
}

/**
 * Save edits without notifying or changing any applied preview.
 * @param {Window} view - Storybook preview.
 * @param {string} css - Portable settings file.
 * @param {object} context - Installed token and component indexes.
 * @returns {boolean} Whether the change survives reload.
 */
export function writeSkinSettingsDraft(view, css, context) {
  const { skin } = parseSkinSettingsFile(css, context);
  return storeSettings(view, skin, css, false);
}

/**
 * Read the last explicit Apply for this skin in this tab.
 * @param {Window} view - Storybook preview.
 * @param {object} context - Installed token and component indexes.
 * @param {string} skin - Skin slug.
 * @returns {object|undefined} Validated settings for this skin.
 */
export function readAppliedSettings(view, context, skin) {
  return readSettings(view, context, skin, true);
}

/**
 * Freeze the validated CSS independently of subsequent edits.
 * @param {Window} view - Storybook preview.
 * @param {string} css - Portable settings file.
 * @param {object} context - Installed token and component indexes.
 * @returns {boolean} Whether the change survives reload.
 */
export function applySkinSettings(view, css, context) {
  const { skin } = parseSkinSettingsFile(css, context);
  if (skin === 'none' || !Object.hasOwn(context.tokens.skins, skin))
    throw new Error('Choose an installed skin before applying settings.');
  return storeSettings(view, skin, css, true);
}

/**
 * Remove just this skin's snapshot, retaining the saved draft.
 * @param {Window} view - Storybook preview.
 * @param {string} skin - Skin slug.
 * @returns {boolean} Whether the change survives reload.
 */
export function clearSkinSettings(view, skin) {
  return storeSettings(view, skin, null, true);
}
