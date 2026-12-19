/**
 * @file Verifies the Storybook manager and Docs palette contrast.
 */

import assert from 'node:assert/strict';
import {
  docsPalette,
  managerPalette,
} from '../../config/emulsify-core/storybook/theme-colors.js';
import { contrastRatio } from '../../src/util/token-story.js';

const managerSurfaces = ['appBg', 'appContentBg', 'appHoverBg'];
const docsSurfaces = ['appBg', 'appContentBg'];
const checks = [
  [
    'Manager',
    managerPalette,
    [
      ['textColor', managerSurfaces, 4.5],
      [
        'textMutedColor',
        [...managerSurfaces, 'barBg', 'buttonBg', 'booleanBg'],
        4.5,
      ],
      ['textInverseColor', ['colorPrimary', 'colorSecondary'], 4.5],
      ['barTextColor', ['barBg'], 4.5],
      ['barHoverColor', ['barBg'], 4.5],
      ['barSelectedColor', ['barBg', 'appBg'], 4.5],
      ['inputTextColor', ['inputBg'], 4.5],
      ['textColor', ['booleanSelectedBg'], 4.5],
      ['inputBorder', ['inputBg', ...managerSurfaces], 3],
      ['buttonBorder', ['buttonBg', 'barBg', 'appHoverBg'], 3],
      ['colorSecondary', ['appBg', 'barBg'], 3],
      ['booleanSelectedBg', ['booleanBg'], 3],
    ],
  ],
  [
    'Docs',
    docsPalette,
    [
      ['textColor', [...docsSurfaces, 'booleanBg', 'booleanSelectedBg'], 4.5],
      ['textMutedColor', [...docsSurfaces, 'inputBg'], 4.5],
      ['colorSecondary', docsSurfaces, 4.5],
      ['textInverseColor', ['colorSecondary'], 4.5],
      ['barTextColor', ['barBg'], 4.5],
      ['barHoverColor', ['barBg'], 4.5],
      ['barSelectedColor', ['barBg'], 4.5],
      ['inputTextColor', ['inputBg'], 4.5],
      ['inputBorder', ['inputBg', ...docsSurfaces], 3],
      ['buttonBorder', ['buttonBg', ...docsSurfaces], 3],
      ['booleanSelectedBg', ['booleanBg'], 3],
    ],
  ],
];

describe.each(checks)('%s palette', (_name, palette, pairs) => {
  test.each(pairs)(
    '%s meets contrast on %j',
    (foreground, backgrounds, minimum) => {
      for (const background of backgrounds) {
        const ratio = contrastRatio(palette[foreground], palette[background]);
        assert.ok(
          ratio >= minimum,
          `${foreground} on ${background} has ${ratio.toFixed(3)}:1 contrast, below ${minimum}:1.`,
        );
      }
    },
  );
});
