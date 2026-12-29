/**
 * @file Shares component specimen setup between the Storybook editors.
 */

import container from '../layout/container/container.twig';
import { installedColorways } from './storybook-colorways.js';
import { loadStorybookIcons } from './storybookIcons.js';

/**
 * Provide the installed Container Colorways for both editor specimens.
 * @param {string} [selection] - Resolved Container Colorway from the toolbar.
 * @returns {object} Installed options in toolbar order, empty for System.
 */
export function themingSpecimenContext(
  selection = installedColorways.selected.value,
) {
  const colorways = [];
  for (const { value, title } of installedColorways.items) {
    if (value !== 'system')
      colorways.push({
        name: value,
        label: title,
        selected: value === selection,
      });
  }
  return { colorways };
}

/**
 * Move the live specimen into a new Twig Container when its selection changes.
 * Keep component behavior, form state and local font previews on the same nodes.
 * @param {HTMLElement} specimen - Editor preview with its initialized children.
 * @param {string} colorway - Installed source for this draft, or empty for System.
 * @param {string} variation - Requested light or dark variation.
 * @returns {HTMLElement} Container on which to preview local overrides.
 */
export function selectSpecimenColorway(specimen, colorway, variation) {
  const previous = specimen.closest('.js-container');
  const selection = [colorway, variation].filter(Boolean).join(' ');
  if (previous.dataset.componentColorway === selection) return previous;

  const template = specimen.ownerDocument.createElement('template');
  template.innerHTML = container({
    container__width: 'full',
    container__spacing: 'none',
    container__colorway: colorway,
    container__colorway__variation: variation,
    container__content: '<!-- specimen -->',
  });
  const next = template.content.firstElementChild;
  next.querySelector('.container__inner').replaceChildren(specimen);
  previous.replaceWith(next);
  return next;
}

/**
 * Load optional behaviors and icons before Twig creates the interactive editor.
 * @returns {Promise<void>} Resolves when installed specimen assets are ready.
 */
export async function loadThemingSpecimen() {
  const behaviors = import.meta.glob([
    '../components/accordion/accordion.js',
    '../components/cta/cta.js',
    '../components/forms/forms.js',
    '../components/navigation/base/base.js',
    '../components/table/table.js',
    '../components/tabs/tabs.js',
  ]);
  // Installed Storybooks may not have Drupal or all of the specimen components.
  await import('./behaviors.js');
  const loads = [
    loadStorybookIcons([
      'arrow-down',
      'arrow-right',
      'chevron-down',
      'chevron-left',
      'chevron-right',
      'circle-check',
      'circle-exclamation',
      'circle-info',
      'mail',
      'search',
      'tag',
    ]),
  ];
  for (const load of Object.values(behaviors)) loads.push(load());
  await Promise.all(loads);
}
