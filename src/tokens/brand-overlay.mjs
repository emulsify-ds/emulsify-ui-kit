/**
 * @file Applies an installed project's DTCG overrides to the kit token source.
 */

import { additionalThemeRoles } from './theme-role-defaults.mjs';

const themeNamePattern = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const reservedThemeNames = ['light', 'dark', 'standard', 'inverse', 'default'];

/** Checks the shared syntax and reserved names for a section theme slug. */
export function isThemeName(name) {
  return (
    typeof name === 'string' &&
    themeNamePattern.test(name) &&
    !reservedThemeNames.includes(name)
  );
}

function isGroup(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function mergeTokens(source, patch, path, complete = false) {
  if (!isGroup(patch)) {
    throw new Error(`Expected a token or group at "${path}".`);
  }
  if (Object.hasOwn(source, '$value')) {
    if (typeof patch.$value !== 'string') {
      throw new Error(`Token "${path}" needs a string $value.`);
    }
    if (patch.$type !== undefined && patch.$type !== source.$type) {
      throw new Error(`Token "${path}" must have type "${source.$type}".`);
    }
    const roleDescription = complete
      ? `Sets the ${path.split('.').at(-1).replaceAll('-', ' ')} role color.`
      : source.$description;
    return { ...source, $description: roleDescription, ...patch };
  }

  const result = { ...source };
  for (const [key, value] of Object.entries(patch)) {
    const child = path ? `${path}.${key}` : key;
    if (!Object.hasOwn(source, key)) {
      throw new Error(`Unknown token "${child}".`);
    }
    result[key] = mergeTokens(source[key], value, child, complete);
  }
  if (complete) {
    for (const key of Object.keys(source)) {
      if (!Object.hasOwn(patch, key)) {
        throw new Error(`Missing required theme definition "${path}.${key}".`);
      }
    }
  }
  return result;
}

/** Accept new roles on old sources, and let new themes derive omitted roles. */
function mergeThemeTokens(source, patch, path, complete) {
  const base = { ...source };
  for (const variation of ['light', 'dark']) {
    if (!isGroup(base[variation])) continue;

    const roles = { ...base[variation] };
    const overrides = patch?.[variation];
    for (const [role, { description }] of Object.entries(
      additionalThemeRoles,
    )) {
      if (isGroup(overrides) && Object.hasOwn(overrides, role)) {
        roles[role] ??= {
          $type: 'color',
          $value: '',
          $description: description,
        };
      } else if (complete) {
        delete roles[role];
      }
    }
    base[variation] = roles;
  }
  return mergeTokens(base, patch, path, complete);
}

/**
 * Merge a brand overlay while retaining the kit's token types and role schema.
 */
export function mergeBrandOverlay(source, overlay) {
  if (!isGroup(overlay))
    throw new Error('The brand overlay must be an object.');

  const { $extensions, themes = {}, ...patch } = overlay;
  const settings = $extensions?.['org.emulsify'];
  const {
    themes: themeNames = source.themeNames,
    defaultTheme = source.defaultTheme,
  } = settings ?? {};

  if (
    !Array.isArray(themeNames) ||
    (settings?.themes !== undefined && themeNames.length === 0)
  ) {
    throw new Error(
      'org.emulsify.themes must be a nonempty list of theme names.',
    );
  }
  if (new Set(themeNames).size !== themeNames.length) {
    throw new Error('org.emulsify.themes must list each theme name once.');
  }
  if (!isGroup(themes))
    throw new Error('The themes override must be an object.');
  for (const name of new Set([...themeNames, ...Object.keys(themes)])) {
    if (!isThemeName(name)) {
      throw new Error(
        `Invalid theme name "${name}". Use a lowercase slug distinct from theme variations and aliases.`,
      );
    }
  }
  if (
    (themeNames.length || defaultTheme) &&
    !themeNames.includes(defaultTheme)
  ) {
    throw new Error(
      `Default theme "${defaultTheme}" is not in org.emulsify.themes.`,
    );
  }
  const configured = { ...source.tokens.themes };
  for (const [name, overrides] of Object.entries(themes)) {
    const exists = Object.hasOwn(configured, name);
    const base = exists
      ? configured[name]
      : source.tokens.themes[source.defaultTheme];
    if (!base) {
      throw new Error(
        `Create a starter theme with npm run theme:new before adding "${name}" in an overlay.`,
      );
    }
    configured[name] = mergeThemeTokens(
      base,
      overrides,
      `themes.${name}`,
      !exists,
    );
  }
  const selected = themeNames.map((name) => {
    if (!Object.hasOwn(configured, name)) {
      throw new Error(`Theme "${name}" has no token definitions.`);
    }
    return [name, configured[name]];
  });
  const tokens = mergeTokens(source.tokens, patch, '');
  return {
    tokens: { ...tokens, themes: Object.fromEntries(selected) },
    themeNames,
    defaultTheme,
  };
}
