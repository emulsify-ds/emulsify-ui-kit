/**
 * @file Derives newly added color roles for projects with older theme sources.
 */

export const additionalThemeRoles = {
  highlight: {
    role: 'link',
    description: 'Paints decorative accents, glows, and gradient stops.',
  },
  'highlight-text': {
    role: 'link',
    description: 'Colors highlight text, including overlines and tags.',
  },
  signal: {
    role: 'primary',
    description: 'Colors decorative signals such as badge dots and date icons.',
  },
  'signal-text': {
    role: 'heading',
    description: 'Colors the text of signals such as New tags.',
  },
  deep: {
    role: 'background',
    variation: 'dark',
    description:
      'Paints the deep surface behind gradients and Postcard panels.',
  },
  'deep-highlight': {
    role: 'layer-2',
    variation: 'dark',
    description: 'Paints the deep highlight in the middle of gradients.',
  },
};

/** Derive from the merged theme so legacy projects keep their palette mappings. */
export function deriveThemeRoles(themes, report) {
  for (const [name, theme] of Object.entries(themes)) {
    for (const variation of ['light', 'dark']) {
      if (!theme[variation]) continue;

      const derived = [];
      for (const [role, fallback] of Object.entries(additionalThemeRoles)) {
        if (Object.hasOwn(theme[variation], role)) continue;

        const token = theme[fallback.variation ?? variation]?.[fallback.role];
        if (!token) continue;
        theme[variation][role] = {
          $type: 'color',
          $value: token.$value,
          $description: fallback.description,
        };
        derived.push(role);
      }
      if (derived.length)
        report(`Derived ${name} ${variation} roles: ${derived.join(', ')}.`);
    }
  }
}
