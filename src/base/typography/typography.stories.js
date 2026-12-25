/**
 * @file Presents Base/Typography examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { storybookContainerContext } from '../../util/storybookContainer.js';
import figma from '../../../config/configma.json' with { type: 'json' };
import { tokenRows, withSkinValues } from '../../util/token-story.js';
import linkUnderlines from './link-underlines.twig';
import template from './typography.twig';
import tokens from '../tokens/tokens.json' with { type: 'json' };

export default {
  title: 'Base/Typography',
  parameters: { controls: { disable: true } },
  render: renderTwig(template, { context: storybookContainerContext }),
};

export const Typography = {
  args: {
    styles: Object.keys(tokens.typography),
    sections: [
      ['Font families', tokens.fontFamilies, 'ff'],
      ['Font sizes', tokens.fontSizes, 'fs'],
      ['Font weights', tokens.fontWeights, 'fw'],
      ['Line heights', tokens.lineHeights, 'lh'],
      ['Letter spacing', tokens.letterSpacings, 'ls'],
    ].map(([title, values, prefix]) => ({
      title,
      rows: withSkinValues(tokenRows(values, prefix), tokens),
    })),
  },
  parameters: { design: { type: 'figma', url: figma.url + figma.typography } },
};

export const LinkUnderlines = {
  render: renderTwig(linkUnderlines, { context: storybookContainerContext }),
};
