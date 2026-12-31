/**
 * @file Send labels to the manager without bundling the token reference there.
 */

import { addons, useEffect, useGlobals } from 'storybook/preview-api';
import { activeSkin, skins } from 'virtual:emulsify-skins';
import {
  parentSkin,
  readSkinPreview,
  rememberSkinSelection,
  skinOptions,
  skinPreviewChange,
} from '../../../../../src/util/storybook-skin-preview.js';
import { colorwayLabel } from '../../../../../src/util/colorway-recipe.js';
import {
  previewChange,
  readPreview,
  rememberSelection,
} from '../../../../../src/util/storybook-colorway-preview.js';
import { installedColorways } from '../../../../../src/util/storybook-colorways.js';

const channel = addons.getChannel();

/**
 * Publish the roster at startup and on request, whichever frame loads first.
 * Only an explicit editor action should change the viewer's selection.
 * @param {boolean} [select] - Whether Apply or Remove prompted the update.
 */
function publish(select = false) {
  const { items, selected } = installedColorways;
  const name = readPreview()?.name;
  const options = [...items];
  if (name)
    options.push({ value: name, title: colorwayLabel(name) + ' (preview)' });
  channel.emit('emulsify:colorways', { options, name, selected, select });
}

channel.on('emulsify:request-colorways', publish);
channel.on('emulsify:select-colorway', rememberSelection);
window.addEventListener(
  previewChange,
  /** Apply or remove the tab preview. */ () => {
    publish(true);
  },
);
publish();

const unlayered = Boolean(
  document.head.querySelector('[data-emulsify-unlayered]'),
);

/**
 * Only advertise a preview when its parent can be loaded in this installation.
 * @param {string} [select] - Selection explicitly requested from Skin Builder.
 */
function publishSkins(select) {
  const options = skinOptions(activeSkin, skins, unlayered);
  const file = readSkinPreview();
  if (file && options.some(({ value }) => value === file.extends)) {
    options.push({ value: file.name, title: file.label + ' (preview)' });
  }
  channel.emit('emulsify:skins', { options, activeSkin, unlayered, select });
}

// In a standalone Canvas the first click can precede Storybook's render
// effect. Hold that choice until the story is ready to update its globals.
let pendingSelection;
channel.on('emulsify:request-skins', publishSkins);
channel.on('emulsify:select-skin', rememberSkinSelection);
window.addEventListener(
  skinPreviewChange,
  /**
   * Synchronize Start From, Apply and Remove with Storybook globals.
   * @param {CustomEvent} event - Selected skin name.
   */
  ({ detail }) => {
    if (window === window.top) pendingSelection = detail;
    publishSkins(detail);
  },
);
publishSkins();

/** Direct links to the builder have no manager to rerender Start From.
 * @param {Function} Story - Preview render callback.
 * @param {object} context - Current story.
 * @returns {object} Rendered preview.
 */
function directBuilder(Story, context) {
  const [, update] = useGlobals();
  useEffect(() => {
    if (
      window !== window.top ||
      context.id !== 'guides-skin-builder--skin-builder'
    )
      return undefined;
    function change() {
      const detail = pendingSelection;
      pendingSelection = undefined;
      if (!detail) return;
      const current = document.querySelector(
        '[data-skin-parent][aria-pressed="true"]',
      );
      if (current && current.dataset.skinParent !== parentSkin(detail))
        update({ skin: detail });
    }
    change();
    window.addEventListener(skinPreviewChange, change);
    return () => window.removeEventListener(skinPreviewChange, change);
  }, [context.id, update]);
  return Story();
}

export const decorators = [directBuilder];
