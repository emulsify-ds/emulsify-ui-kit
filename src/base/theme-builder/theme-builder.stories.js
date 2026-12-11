/**
 * @file Presents the interactive Theme Builder in installed Storybooks.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { loadStorybookIcons } from '../../util/storybookIcons.js';
import {
  initThemeBuilder,
  themeBuilderContext,
} from '../../util/theme-builder.js';
import template from './theme-builder.twig';

// The builder is part of Base and can run with any installed component set.
const behaviors = import.meta.glob(
  [
    '../../components/accordion/accordion.js',
    '../../components/cta/cta.js',
    '../../components/navigation/base/base.js',
    '../../components/table/table.js',
    '../../components/tabs/tabs.js',
  ],
  { eager: true },
);

const context = themeBuilderContext();

export default {
  title: 'Guides/Theme Builder',
  parameters: { controls: { disable: true } },
  // Twig refreshes its markup as inline SVG sources arrive. Load the specimen
  // icons first so it leaves the builder's initialized controls in place.
  loaders: [
    () =>
      loadStorybookIcons([
        'arrow-right',
        'chevron-down',
        'chevron-left',
        'chevron-right',
        'circle-exclamation',
        'circle-info',
        'mail',
      ]),
  ],
  render: renderTwig(() => template(context)),
};

export const ThemeBuilder = {
  play: ({ canvasElement }) => {
    // Keep the optional behavior modules in the story's bundle.
    void behaviors;
    initThemeBuilder(canvasElement, { initialSettings: { name: 'Emulsify' } });
  },
};
