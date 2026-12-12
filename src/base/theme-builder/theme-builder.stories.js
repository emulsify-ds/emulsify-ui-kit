/**
 * @file Presents the interactive Theme Builder in installed Storybooks.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { loadStorybookIcons } from '../../util/storybookIcons.js';
import { initThemeBuilderTransfer } from '../../util/storybook-theme-builder-transfer.js';
import { themeBuilderPresets } from '../../util/storybook-theme-presets.js';
import { themeBuilderContext } from '../../util/theme-builder.js';
import template from './theme-builder.twig';

const context = themeBuilderContext();
const panelSelectors = {
  hooks: '[data-theme-builder-hooks]',
  sections: '[data-theme-builder-section-themes]',
  exports: '[data-theme-builder-design-exports]',
  fonts: '[data-theme-builder-local-fonts]',
};

export default {
  title: 'Guides/Theme Builder',
  parameters: { controls: { disable: true } },
  // Twig refreshes its markup as inline SVG sources arrive. Load the specimen
  // icons first so it leaves the builder's initialized controls in place.
  loaders: [
    async () => {
      // Base ships independently of the specimen's optional components.
      const behaviors = import.meta.glob([
        '../../components/accordion/accordion.js',
        '../../components/cta/cta.js',
        '../../components/navigation/base/base.js',
        '../../components/table/table.js',
        '../../components/tabs/tabs.js',
      ]);
      // Standalone Storybook needs the shim before evaluating component scripts.
      await import('../../util/behaviors.js');
      await Promise.all([
        ...Object.values(behaviors).map((load) => load()),
        loadStorybookIcons([
          'arrow-right',
          'chevron-down',
          'chevron-left',
          'chevron-right',
          'circle-exclamation',
          'circle-info',
          'mail',
        ]),
      ]);
    },
  ],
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
        { suffix: ' (Component Hooks)', args: { panel: 'hooks' } },
        { suffix: ' (Section Themes)', args: { panel: 'sections' } },
        { suffix: ' (Design Tool Exports)', args: { panel: 'exports' } },
        { suffix: ' (Local Font Preview)', args: { panel: 'fonts' } },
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
