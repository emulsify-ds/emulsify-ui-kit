/**
 * @file Reads the authored recipe templates as text for Storybook Docs.
 */

const sources = import.meta.glob('./sections/*.twig', {
  eager: true,
  import: 'default',
  query: '?raw',
});

/**
 * Look up the source as compiled by Vite's raw asset loader.
 *
 * @param {string} id - Recipe filename without its extension.
 * @returns {string} The unmodified Twig text.
 */
export function recipeSource(id) {
  return sources[`./sections/${id}.twig`];
}
