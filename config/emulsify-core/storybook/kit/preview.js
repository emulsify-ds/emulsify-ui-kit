/** @file Preview controls, landmarks and behaviors for all three platforms. */

import { createElement } from 'react';
import { useEffect } from 'storybook/preview-api';
import * as skins from 'virtual:emulsify-skins';
import settings from '../../../../project.emulsify.json';
import { createStorybookTheming } from '../../../../src/util/storybook-theming.js';
import '../../../../src/util/copy-usage.js';
// The package export omits the leading `./` required by Vite.
import once from '../../../../node_modules/@drupal/once/src/once.js';

// A direct story URL can import a component before Core's async Drupal shim.
window.Drupal ??= {};
window.Drupal.behaviors ??= {};
window.once = once;

const unlayered = Boolean(
  document.head.querySelector('[data-emulsify-unlayered]'),
);
const theming = createStorybookTheming({
  skins,
  unlayered,
  colorwayToolbar: true,
});
export const { globalTypes, initialGlobals, loaders } = theming;

export const decorators = [
  ...theming.decorators,
  (Story, { parameters, viewMode }) =>
    viewMode === 'story' && !parameters.hasPageMain
      ? createElement('main', null, Story())
      : Story(),
];

// Core attaches Drupal behaviors itself. Elsewhere, attach after Storybook
// mounts the story and whenever Controls replace its markup.
if (settings.project.platform !== 'drupal') {
  await import('../../../../src/util/behaviors.js');
  decorators.push((Story, { args }) => {
    useEffect(() => {
      window.Drupal.attachBehaviors();
    }, [args]);
    return Story();
  });
}

export const parameters = {
  ...(unlayered && { unlayeredSkin: skins.activeSkin }),
  actions: { argTypesRegex: '^on[A-Z].*' },
  // Autodocs in installed themes repeats the primary story under Stories
  // when there is a second story. Twig already appears above Controls.
  docs: {
    stories: {
      filter: (story) => !story.parameters.emulsifyPrimaryOnly,
    },
  },
  layout: 'fullscreen',
};
