/**
 * @file Derives newly added color roles for projects with older colorway sources.
 */

export const additionalColorwayRoles = {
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

/** Derive from the merged colorway so legacy projects keep their palette mappings. */
export function deriveColorwayRoles(colorways, report) {
  for (const [name, colorway] of Object.entries(colorways)) {
    for (const variation of ['light', 'dark']) {
      if (!colorway[variation]) continue;

      const derived = [];
      for (const [role, fallback] of Object.entries(additionalColorwayRoles)) {
        if (Object.hasOwn(colorway[variation], role)) continue;

        const token =
          colorway[fallback.variation ?? variation]?.[fallback.role];
        if (!token) continue;
        colorway[variation][role] = {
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
