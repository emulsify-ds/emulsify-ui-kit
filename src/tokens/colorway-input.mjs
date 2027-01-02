/**
 * @file Translate legacy theme keys without rewriting project files or foreign extensions.
 */

const legacyKeys = { themes: 'colorways', defaultTheme: 'defaultColorway' };

/** Normalize only a kit-owned roster or the root of a DTCG overlay. */
export function colorwayKeys(input, location, warn = console.warn) {
  const output = { ...input };
  for (const [old, key] of Object.entries(legacyKeys)) {
    if (!Object.hasOwn(output, old)) continue;
    if (Object.hasOwn(output, key)) {
      throw new Error(
        `${location} contains both "${old}" and "${key}". Keep only "${key}".`,
      );
    }
    warn(`${location} uses legacy "${old}". Rename it to "${key}".`);
    output[key] = output[old];
    delete output[old];
  }
  return output;
}

/** Translate a freshly parsed overlay for both the build and the editor. */
export function normalizeColorwayOverlay(input, warn = console.warn) {
  const overlay = colorwayKeys(input, 'Token overlay', warn);
  const settings = overlay.$extensions?.['org.emulsify'];
  if (settings) {
    overlay.$extensions = {
      ...overlay.$extensions,
      'org.emulsify': colorwayKeys(settings, 'org.emulsify', warn),
    };
  }
  return translateColorwayRefs(overlay, 'Token overlay', warn);
}

/** Only token values are DTCG references. Skip metadata and vendor extensions. */
export function translateColorwayRefs(group, location, warn = console.warn) {
  let changed = false;
  function visit(node) {
    if (!node || typeof node !== 'object') return;
    if (typeof node.$value === 'string' && node.$value.includes('{themes.')) {
      node.$value = node.$value.replaceAll('{themes.', '{colorways.');
      changed = true;
    }
    for (const [key, value] of Object.entries(node)) {
      if (!key.startsWith('$')) visit(value);
    }
  }
  visit(group);
  if (changed)
    warn(
      `${location} uses legacy "{themes.…}" references. Use "{colorways.…}".`,
    );
  return group;
}
