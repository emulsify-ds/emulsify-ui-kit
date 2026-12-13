/**
 * @file Presents the interactive Theme Builder in installed Storybooks.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { initThemeBuilderTransfer } from '../../util/storybook-theme-builder-transfer.js';
import { loadThemingSpecimen } from '../../util/storybook-theming-specimen.js';
import { themeBuilderPresets } from '../../util/storybook-theme-presets.js';
import { themeBuilderContext } from '../../util/theme-builder.js';
import template from './theme-builder.twig';

const context = themeBuilderContext();
const panelSelectors = {
  sections: '[data-theme-builder-section-themes]',
  exports: '[data-theme-builder-design-exports]',
};

export default {
  title: 'Guides/Theme Builder',
  parameters: { controls: { disable: true } },
  loaders: [loadThemingSpecimen],
  render: renderTwig(() => template(context)),
};

export const ThemeBuilder = {
  args: { preset: null, panel: null },
  parameters: {
    percy: {
      waitForSelector: '.js-theme-builder[data-ready]',
      args: { preset: 'Emulsify' },
      additionalSnapshots: [
        { suffix: ' (Basil)', args: { preset: 'Basil' } },
        { suffix: ' (Plum)', args: { preset: 'Plum' } },
        { suffix: ' (Section Themes)', args: { panel: 'sections' } },
        { suffix: ' (Design Tool Exports)', args: { panel: 'exports' } },
      ],
    },
  },
  play: ({ canvasElement, args }) => {
    if (!context.themes.length) return;
    window.Drupal?.attachBehaviors(canvasElement);
    initThemeBuilderTransfer(canvasElement, {
      presets: themeBuilderPresets,
      initialSettings: Object.hasOwn(themeBuilderPresets, args.preset)
        ? themeBuilderPresets[args.preset]
        : undefined,
    });
    if (!Object.hasOwn(panelSelectors, args.panel)) return;
    let panel = canvasElement
      .querySelector(panelSelectors[args.panel])
      ?.closest('details');
    while (panel) {
      panel.open = true;
      panel = panel.parentElement.closest('details');
    }
  },
};
