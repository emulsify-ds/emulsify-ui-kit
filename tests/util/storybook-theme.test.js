/**
 * @file Checks the kit's branding and the contrast of Core's manager theme.
 */

import assert from 'node:assert/strict';
import { createEmulsifyTheme } from '@emulsify/core/storybook';
import theme from '../../config/emulsify-core/storybook/theme.js';
import { contrastRatio } from '../../src/util/token-story.js';

test('the kit changes only the four brand settings in the shared theme', () => {
  assert.deepEqual(
    theme,
    createEmulsifyTheme({
      brandTitle: 'Emulsify UI Kit',
      brandImage: './assets/images/logo-text-white.svg',
      brandUrl: './',
      brandTarget: '_self',
    }),
  );
});

const managerSurfaces = ['appBg', 'appContentBg', 'appHoverBg'];
const pairs = [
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
];

test.each(pairs)(
  '%s meets contrast on %j',
  (foreground, backgrounds, minimum) => {
    for (const background of backgrounds) {
      const ratio = contrastRatio(theme[foreground], theme[background]);
      assert.ok(
        ratio >= minimum,
        `${foreground} on ${background} has ${ratio.toFixed(3)}:1 contrast, below ${minimum}:1.`,
      );
    }
  },
);
