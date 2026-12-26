/**
 * @file Presents the Skin Settings editor in installed Storybooks.
 */

import { renderTwig } from '@emulsify/core/storybook';
import {
  initSkinSettings,
  skinSettingsContext,
} from '../../util/skin-settings.js';
import { loadThemingSpecimen } from '../../util/storybook-theming-specimen.js';
import { installedColorways } from '../../util/storybook-colorways.js';
import template from './skin-settings.twig';

const panels = new Set(['tokens', 'density', 'hooks', 'fonts']);

export default {
  title: 'Guides/Skin Settings',
  parameters: { controls: { disable: true } },
  loaders: [loadThemingSpecimen],
  render: renderTwig(template, {
    context: (args, story) =>
      skinSettingsContext(
        installedColorways.context(args, story),
        story?.parameters?.unlayeredSkin,
      ),
  }),
};

export const SkinSettings = {
  args: { preset: null, panel: null },
  parameters: {
    percy: {
      waitForSelector: '.js-skin-settings[data-ready]',
      args: { preset: 'None' },
      additionalSnapshots: [
        { suffix: ' (Serif)', args: { preset: 'Serif' } },
        { suffix: ' (Rounded)', args: { preset: 'Rounded' } },
      ],
    },
  },
  play: ({ canvasElement, args, globals }) => {
    window.Drupal?.attachBehaviors(canvasElement);
    initSkinSettings(canvasElement, {
      activeSkin: globals.skin,
      preset: args.preset,
    });
    if (panels.has(args.panel)) {
      const group = canvasElement.querySelector(
        `[data-skin-settings-${args.panel}]`,
      );
      const panel = group?.matches('details')
        ? group
        : group?.querySelector('details');
      if (panel) panel.open = true;
    }
  },
};
