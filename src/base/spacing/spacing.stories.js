/**
 * @file Presents Base/Spacing examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { storybookContainerContext } from '../../util/storybookContainer.js';
import figma from '../../../config/configma.json' with { type: 'json' };
import { tokenRows } from '../../util/token-story.js';
import template from '../../util/_token-story.twig';
import tokens from '../tokens/tokens.json' with { type: 'json' };

export default {
  title: 'Base/Spacing',
  parameters: { controls: { disable: true } },
  render: renderTwig(template, { context: storybookContainerContext }),
};

export const Spacing = {
  args: {
    heading: 'Spacing',
    sections: [{ rows: tokenRows(tokens.spacing, 'space', 'space') }],
  },
  parameters: { design: { type: 'figma', url: figma.url + figma.spacing } },
};
