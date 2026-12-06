/**
 * @file Presents Base/Colors examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { contrastRatio, tokenRows } from '../../util/token-story.js';
import template from '../../util/_token-story.twig';
import tokens from '../tokens/tokens.json' with { type: 'json' };

export default {
  title: 'Base/Colors',
  parameters: { controls: { disable: true } },
  render: renderTwig(template),
};

function colorStory(theme) {
  const { label, light, dark } = tokens.themes[theme];
  return {
    args: {
      heading: label,
      description:
        'Each ratio compares the role with its variation’s background. Layer and Field rows show the two fills used for each. The texture swatch shows the translucent role over the background.',
      sections: [
        ['Light', light],
        ['Dark', dark],
      ].map(([title, colors]) => ({
        title: `${title} · ${colors.background}`,
        themeScope: `${theme} ${title.toLowerCase()}`,
        rows: tokenRows(colors, 'clr', 'color').map((row) => ({
          ...row,
          contrast:
            row.name === 'texture'
              ? undefined
              : contrastRatio(row.value, colors.background).toFixed(2),
        })),
      })),
    },
  };
}

export const CastIron = colorStory('cast-iron');
export const SeaSalt = colorStory('sea-salt');
export const BluePlate = colorStory('blue-plate');
export const PilotLight = colorStory('pilot-light');
