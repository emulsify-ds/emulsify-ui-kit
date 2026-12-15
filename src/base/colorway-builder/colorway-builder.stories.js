/**
 * @file Presents the interactive Colorway Builder in installed Storybooks.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { initColorwayBuilderTransfer } from '../../util/storybook-colorway-builder-transfer.js';
import { loadThemingSpecimen } from '../../util/storybook-theming-specimen.js';
import { installedColorways } from '../../util/storybook-colorways.js';
import {
  editableColorways,
  colorwayPalette,
} from '../../util/colorway-builder-mappings.js';
import tokens from '../tokens/tokens.json' with { type: 'json' };
import { colorwayBuilderContext } from '../../util/colorway-builder.js';
import template from './colorway-builder.twig';

const { items, selected } = installedColorways;
const hasColorways = selected.value !== 'system';
const panelSelectors = {
  mappings: '[data-colorway-builder-mappings]',
  exports: '[data-colorway-builder-design-exports]',
};

export default {
  title: 'Guides/Colorway Builder',
  parameters: { controls: { disable: true } },
  loaders: [loadThemingSpecimen],
  render: renderTwig(
    (selection) => template(colorwayBuilderContext(selection)),
    {
      context: installedColorways.context,
    },
  ),
};

export const ColorwayBuilder = {
  args: { draft: null, panel: null },
  parameters: {
    percy: {
      waitForSelector: '.js-colorway-builder[data-ready]',
      args: { draft: 'installed' },
      additionalSnapshots: hasColorways
        ? [
            ...items.map(({ value, title }) => ({
              suffix: ` (${title} Dark)`,
              globals: { colorway: value, colorwayVariation: 'dark' },
              args: { panel: 'mappings', draft: 'installed' },
            })),
            {
              suffix: ' (Custom Draft)',
              args: { panel: 'mappings', draft: 'custom' },
            },
            {
              suffix: ' (Design Tool Exports)',
              args: { panel: 'exports', draft: 'custom' },
            },
          ]
        : [],
    },
  },
  play: ({ canvasElement, args }) => {
    if (!hasColorways) return;
    window.Drupal?.attachBehaviors(canvasElement);
    // Snapshot drafts never alter a reader's saved settings or tab preview.
    let initialSettings;
    if (args.draft === 'installed') initialSettings = {};
    if (args.draft === 'custom') {
      const colorways = editableColorways({}, tokens);
      const entry = colorways.find(({ name }) => name === selected.value);
      const palette = colorwayPalette(tokens);
      const step = palette.includes('--pal-support-900')
        ? '--pal-support-900'
        : palette[0];
      entry.light = { heading: step };
      initialSettings = { name: 'Studio', colorways };
    }
    initColorwayBuilderTransfer(canvasElement, { initialSettings });
    if (!Object.hasOwn(panelSelectors, args.panel)) return;
    const group = canvasElement.querySelector(panelSelectors[args.panel]);
    let panel = group?.matches('details')
      ? group
      : group?.querySelector('details');
    while (panel) {
      panel.open = true;
      panel = panel.parentElement.closest('details');
    }
  },
};
