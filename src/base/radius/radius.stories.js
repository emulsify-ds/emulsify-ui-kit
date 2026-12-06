/**
 * @file Presents Base/Radius examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import figma from '../../../config/configma.json' with { type: 'json' };
import { tokenRows } from '../../util/token-story.js';
import template from '../../util/_token-story.twig';
import tokens from '../tokens/tokens.json' with { type: 'json' };

export default {
  title: 'Base/Radius',
  parameters: { controls: { disable: true } },
  render: renderTwig(template),
};

export const Radius = {
  args: {
    heading: 'Radius',
    sections: [
      { title: 'Border radius', rows: tokenRows(tokens.radius, 'r', 'radius') },
      { title: 'Border width', rows: tokenRows(tokens.borderWidths, 'bw') },
    ],
  },
  parameters: { design: { type: 'figma', url: figma.url + figma.radius } },
};
