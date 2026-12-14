/**
 * @file Shares component specimen setup between the Storybook editors.
 */

import container from '../layout/container/container.twig';
import tokens from '../base/tokens/tokens.json' with { type: 'json' };
import { loadStorybookIcons } from './storybookIcons.js';

/**
 * Provide the installed theme options for a Twig specimen.
 * @returns {object} Installed colorway options and initial selection.
 */
export function themingSpecimenContext() {
  const themes = [];
  for (const [name, { label }] of Object.entries(tokens.colorways)) {
    themes.push({ name, label, selected: name === tokens.defaultColorway });
  }
  return { themes };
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
    '../components/navigation/base/base.js',
    '../components/table/table.js',
    '../components/tabs/tabs.js',
  ]);
  // Installed Storybooks may not have Drupal or all of the specimen components.
  await import('./behaviors.js');
  const loads = [
    loadStorybookIcons([
      'arrow-right',
      'chevron-down',
      'chevron-left',
      'chevron-right',
      'circle-exclamation',
      'circle-info',
      'mail',
    ]),
  ];
  for (const load of Object.values(behaviors)) loads.push(load());
  await Promise.all(loads);
}
