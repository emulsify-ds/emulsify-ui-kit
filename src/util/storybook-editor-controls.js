/**
 * @file Renders dynamic editor controls with the same Twig as the initial page.
 */

import controls from '../base/_editor-controls.twig';

/**
 * Render a fragment without inserting draft values into a markup string.
 * @param {Document} document - Editor preview document.
 * @param {string} part - Fragment name from the shared editor template.
 * @param {object} context - Field or matrix data for that fragment.
 * @returns {DocumentFragment} Rendered nodes ready for insertion.
 */
export function editorFragment(document, part, context) {
  const template = document.createElement('template');
  template.innerHTML = controls({ editor_part: part, ...context });
  return template.content;
}

/**
 * Preserve the original help anchor when Form Input supplies its own suffix.
 * @param {HTMLElement} input - Native control with one generated description.
 * @param {string} id - Existing editor help ID used by links and saved views.
 * @returns {HTMLElement} Associated help element.
 */
export function editorHelp(input, id) {
  const help = input.ownerDocument.getElementById(
    input.getAttribute('aria-describedby'),
  );
  if (help.id !== id) {
    help.id = id;
    input.setAttribute('aria-describedby', id);
  }
  return help;
}
