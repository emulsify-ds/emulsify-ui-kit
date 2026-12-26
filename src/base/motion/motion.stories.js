/**
 * @file Presents Base/Motion examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { storybookContainerContext } from '../../util/storybookContainer.js';
import { initMotionDemo } from '../../util/motion-demo.js';
import { tokenRows, withSkinValues } from '../../util/token-story.js';
import tokens from '../tokens/tokens.json' with { type: 'json' };
import template from './motion.twig';

// Keep copied CSS usable in skins that inherit the original motion hooks.
const rows = withSkinValues(tokenRows(tokens.motion, 'mo'), tokens);
for (const row of rows) {
  if (row.name.startsWith('duration-')) {
    row.usage = `var(--mo-${row.name}, var(--mo-duration))`;
  } else if (row.name === 'easing-settle') {
    row.usage = 'var(--mo-easing-settle, var(--mo-easing))';
  } else if (row.name.startsWith('distance-')) {
    row.usage = `var(--mo-${row.name}, ${row.value})`;
  }
}

export default {
  title: 'Base/Motion',
  parameters: { controls: { disable: true } },
  render: renderTwig(template, { context: storybookContainerContext }),
};

export const Motion = {
  args: {
    sections: [{ title: 'Tokens', rows }],
  },
  play: ({ canvasElement }) => initMotionDemo(canvasElement),
};
