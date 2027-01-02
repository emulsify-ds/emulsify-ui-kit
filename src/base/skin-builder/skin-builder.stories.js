/** @file Builds a child skin from either installed parent. */
import { renderTwig } from '@emulsify/core/storybook';
import { installedColorways } from '../../util/storybook-colorways.js';
import {
  initSkinBuilder,
  skinBuilderContext,
} from '../../util/skin-builder.js';
import { initSkinPreview, loadSkinPreview } from './preview.js';
import template from './skin-builder.twig';

// Storybook serves /assets before Vite in development, so an eager import
// gets an image instead of a module. Only load the bundled URLs in a build:
// the standalone starter's build has no other copy of these photos.
const gallery = '../../../assets/images/example/gallery/';
const photos = import.meta.env
  ? import.meta.glob(
      '../../../assets/images/example/gallery/{aurora,amazon-river-thumb,patagonia-thumb,namib-dunes-thumb}.webp',
      { query: '?url', import: 'default' },
    )
  : null;
const previewPhotos = {};
for (const name of [
  'aurora',
  'amazon-river-thumb',
  'patagonia-thumb',
  'namib-dunes-thumb',
]) {
  if (!photos || gallery + name + '.webp' in photos)
    previewPhotos[name] = './assets/images/example/gallery/' + name + '.webp';
}

export default {
  title: 'Guides/Skin Builder',
  parameters: { controls: { disable: true } },
  loaders: [
    async () => {
      await loadSkinPreview();
      if (!import.meta.env.DEV) {
        await Promise.all(
          Object.keys(previewPhotos).map(async (name) => {
            previewPhotos[name] = await photos[gallery + name + '.webp']();
          }),
        );
      }
      // Core reattaches behaviors after a toolbar change, including when
      // Storybook reuses the current story without replaying it.
      window.Drupal.behaviors.skinBuilder = {
        attach(canvas) {
          const root = canvas.querySelector('.js-skin-builder');
          if (!root || root.hasAttribute('data-ready')) return;
          const { currentSkin, variation, fixedSkin, panel } = root.dataset;
          initSkinPreview(canvas);
          initSkinBuilder(
            canvas,
            { skin: currentSkin, colorwayVariation: variation },
            fixedSkin,
            panel,
          );
        },
      };
    },
  ],
  render: renderTwig(template, {
    context: (args, story) =>
      skinBuilderContext(
        { ...installedColorways.context(args, story), previewPhotos },
        story.globals?.skin,
        story.parameters?.unlayeredSkin,
      ),
  }),
};

export const SkinBuilder = {
  args: { panel: null },
  play: ({ canvasElement }) => {
    window.Drupal?.attachBehaviors(canvasElement);
  },
};
