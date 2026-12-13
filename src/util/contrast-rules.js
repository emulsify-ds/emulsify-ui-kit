/**
 * @file Shares the token contrast pairs between the builder and command-line audit.
 */

const surfaces = ['background', 'layer-1', 'layer-2', 'field-1', 'field-2'];

export const contrastPairs = [];
for (const foreground of ['body', 'heading', 'link', 'link-hover']) {
  for (const surface of surfaces)
    contrastPairs.push([foreground, surface, 4.5]);
}
contrastPairs.push(['on-error', 'error', 4.5]);
for (const surface of surfaces) contrastPairs.push(['border', surface, 3]);
for (const surface of surfaces.slice(0, 3))
  contrastPairs.push(['focus', surface, 3]);

for (const surface of surfaces.slice(0, 3)) {
  contrastPairs.push(['highlight-text', surface, 4.5]);
  contrastPairs.push(['signal-text', surface, 4.5]);
}
for (const surface of surfaces.slice(0, 2))
  contrastPairs.push(['highlight', surface, 3]);

// These surfaces always display dark-variation ink, including in a light section.
for (const surface of ['deep', 'deep-highlight']) {
  for (const foreground of ['body', 'heading', 'link'])
    contrastPairs.push([foreground, surface, 4.5, 'dark']);
}

const roles = new Set();
for (const [foreground, surface] of contrastPairs) {
  roles.add(foreground);
  roles.add(surface);
}
export const contrastRoles = [...roles];
