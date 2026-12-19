/**
 * @file Presents Base/Motion examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { storybookContainerContext } from '../../util/storybookContainer.js';
import { initMotionDemo } from '../../util/motion-demo.js';
import { tokenRows } from '../../util/token-story.js';
import tokens from '../tokens/tokens.json' with { type: 'json' };
import template from './motion.twig';

export default {
  title: 'Base/Motion',
  parameters: { controls: { disable: true } },
  render: renderTwig(template, { context: storybookContainerContext }),
};

export const Motion = {
  args: {
    sections: [{ title: 'Tokens', rows: tokenRows(tokens.motion, 'mo') }],
  },
  play: ({ canvasElement }) => initMotionDemo(canvasElement),
};
