/**
 * @file Shares component specimen setup between the Storybook editors.
 */

import { loadStorybookIcons } from './storybookIcons.js';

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
