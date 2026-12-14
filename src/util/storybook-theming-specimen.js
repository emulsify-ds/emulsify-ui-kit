/**
 * @file Shares component specimen setup between the Storybook editors.
 */

import tokens from '../base/tokens/tokens.json' with { type: 'json' };
import { loadStorybookIcons } from './storybookIcons.js';

/**
 * Provide the installed theme options for a Twig specimen.
 * @returns {object} Options and the initial component theme scope.
 */
export function themingSpecimenContext() {
  const themes = [];
  for (const [name, { label }] of Object.entries(tokens.colorways)) {
    themes.push({ name, label, selected: name === tokens.defaultColorway });
  }
  return {
    themes,
    default_scope: tokens.defaultColorway
      ? `${tokens.defaultColorway} light`
      : 'light',
  };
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
