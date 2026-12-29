/**
 * @file Send labels to the manager without bundling the token reference there.
 */

import { addons } from 'storybook/preview-api';
import { colorwayLabel } from '../../../../src/util/colorway-recipe.js';
import {
  previewChange,
  readPreview,
  rememberSelection,
} from '../../../../src/util/storybook-colorway-preview.js';
import { installedColorways } from '../../../../src/util/storybook-colorways.js';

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
