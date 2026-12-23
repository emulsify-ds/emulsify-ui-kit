/**
 * @file Defines the Skin Settings presets and resolves their density values.
 */

export const skinSettingsPresets = {
  None: { density: 1, overrides: {} },
  Serif: {
    density: 1.25,
    overrides: {
      // prettier-ignore
      '--ff-heading': '\'Source Serif 4\', \'Source Serif 4 Fallback\', Georgia, serif',
      '--r-sm': '0',
      '--r-md': '0',
      '--r-lg': '0',
      '--space-section': 'var(--space-48)',
    },
  },
  Rounded: {
    density: 0.875,
    overrides: {
      '--r-sm': '0.5rem',
      '--r-md': '1rem',
      '--r-lg': '1.75rem',
      '--space-section': 'var(--space-24)',
    },
  },
};

/**
 * Scales the spacing steps and applies the explicit root overrides.
 * @param {object} draft - Skin Settings tool state.
 * @param {number} [draft.density] - Positive factor applied to the spacing scale.
 * @param {object} [draft.overrides] - Tokens and hooks supplied explicitly.
 * @param {object} tokens - Generated Base token reference.
 * @returns {object} Preview and export declarations.
 */
export function settingsDeclarations({ density = 1, overrides = {} }, tokens) {
  if (!Number.isFinite(density) || density <= 0)
    throw new Error('Enter a positive spacing factor.');
  const declarations = {};
  if (density !== 1) {
    for (const { name, value } of tokens.reference) {
      if (!/^--space-\d+$/u.test(name)) continue;
      const parts = /^(-?(?:\d+\.?\d*|\.\d+))([a-z%]*)$/iu.exec(value);
      if (!parts) throw new Error(`The value of ${name} cannot be scaled.`);
      declarations[name] =
        `${Number((Number(parts[1]) * density).toFixed(6))}${parts[2]}`;
    }
  }
  return { ...declarations, ...overrides };
}
