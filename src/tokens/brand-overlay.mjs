/**
 * @file Applies an installed project's DTCG overrides to the kit token source.
 */

import { additionalColorwayRoles } from './colorway-role-defaults.mjs';
import { colorwayKeys, normalizeColorwayOverlay } from './colorway-input.mjs';

const colorwayNamePattern = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const reservedColorwayNames = [
  'light',
  'dark',
  'standard',
  'inverse',
  'default',
  'palette',
  'none',
  'all',
  'system',
  // Style Dictionary drops this key while constructing token groups.
  'constructor',
];

/** Checks the shared syntax and reserved names for a section colorway slug. */
export function isColorwayName(name) {
  return (
    typeof name === 'string' &&
    colorwayNamePattern.test(name) &&
    !reservedColorwayNames.includes(name)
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
        throw new Error(
          `Missing required colorway definition "${path}.${key}".`,
        );
      }
    }
  }
  return result;
}

/** Accept new roles on old sources, and let new colorways derive omitted roles. */
function mergeColorwayTokens(source, patch, path, complete) {
  // A new name inherits only the default colorway's role contract.
  const base = complete
    ? { light: source.light, dark: source.dark }
    : { ...source };
  for (const variation of ['light', 'dark']) {
    if (!isGroup(base[variation])) continue;

    const roles = { ...base[variation] };
    const overrides = patch?.[variation];
    for (const [role, { description }] of Object.entries(
      additionalColorwayRoles,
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
export function mergeBrandOverlay(source, overlay, warn = console.warn) {
  if (!isGroup(overlay))
    throw new Error('The brand overlay must be an object.');

  const {
    $extensions,
    colorways = {},
    ...patch
  } = normalizeColorwayOverlay(structuredClone(overlay), warn);
  const settings = $extensions?.['org.emulsify'] ?? {};
  const {
    colorways: colorwayNames = source.colorwayNames,
    defaultColorway = source.defaultColorway,
  } = settings;

  if (
    !Array.isArray(colorwayNames) ||
    (settings.colorways !== undefined && colorwayNames.length === 0)
  ) {
    throw new Error(
      'org.emulsify.colorways must be a nonempty list of colorway names.',
    );
  }
  if (new Set(colorwayNames).size !== colorwayNames.length) {
    throw new Error(
      'org.emulsify.colorways must list each colorway name once.',
    );
  }
  if (!isGroup(colorways))
    throw new Error('The colorways override must be an object.');
  for (const name of new Set([...colorwayNames, ...Object.keys(colorways)])) {
    if (!isColorwayName(name)) {
      throw new Error(
        `Invalid colorway name "${name}". Use a lowercase slug distinct from colorway variations and aliases.`,
      );
    }
  }
  if (
    (colorwayNames.length || defaultColorway) &&
    !colorwayNames.includes(defaultColorway)
  ) {
    throw new Error(
      `Default colorway "${defaultColorway}" is not in org.emulsify.colorways.`,
    );
  }
  const configured = { ...source.tokens.colorways };
  for (const [name, overrides] of Object.entries(colorways)) {
    const exists = Object.hasOwn(configured, name);
    const base = exists
      ? configured[name]
      : source.tokens.colorways[source.defaultColorway];
    if (!base) {
      throw new Error(
        `Create a starter colorway with npm run colorway:new before adding "${name}" in an overlay.`,
      );
    }
    configured[name] = mergeColorwayTokens(
      base,
      overrides,
      `colorways.${name}`,
      !exists,
    );
  }
  const selected = colorwayNames.map((name) => {
    if (!Object.hasOwn(configured, name)) {
      throw new Error(`Colorway "${name}" has no token definitions.`);
    }
    return [name, configured[name]];
  });
  const tokens = mergeTokens(source.tokens, patch, '');
  return {
    tokens: { ...tokens, colorways: Object.fromEntries(selected) },
    colorwayNames,
    defaultColorway,
    ...(settings.hooks !== undefined && {
      hookOverrides: isGroup(settings.hooks)
        ? colorwayKeys(settings.hooks, 'org.emulsify.hooks', warn)
        : settings.hooks,
    }),
  };
}
