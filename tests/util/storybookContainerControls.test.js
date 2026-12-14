/**
 * @file Tests legacy and component-specific Container controls.
 */

import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../src/util/storybookContainerControls.js';

const themeOptions = ['cast-iron', 'sea-salt', 'blue-plate', 'pilot-light'];
const themeLabels = {
  'cast-iron': 'Cast Iron',
  'sea-salt': 'Sea Salt',
  'blue-plate': 'Blue Plate',
  'pilot-light': 'Pilot Light',
};

test('preserves the width control and args for existing stories', () => {
  expect(createContainerWidthControls()).toStrictEqual({
    argTypes: {
      width: {
        name: 'Container width',
        control: 'select',
        options: ['narrow', 'content', 'wide', 'full'],
        table: { category: 'Appearance' },
      },
    },
    args: { width: 'content' },
  });
});

test('accepts a labelled width control with its own arg, default, and condition', () => {
  const condition = { arg: 'showImage' };

  expect(
    createContainerWidthControls({
      componentName: 'Image',
      widthArg: 'imageWidth',
      defaultWidth: 'wide',
      condition,
    }),
  ).toStrictEqual({
    argTypes: {
      imageWidth: {
        name: 'Image Width',
        control: {
          type: 'select',
          labels: {
            narrow: 'Narrow',
            content: 'Standard',
            wide: 'Wide',
            full: 'Full',
          },
        },
        options: ['narrow', 'content', 'wide', 'full'],
        if: condition,
        table: { category: 'Appearance' },
      },
    },
    args: { imageWidth: 'wide' },
  });
});

test('offers named palette options and labels to existing stories', () => {
  expect(createContainerThemeControls()).toStrictEqual({
    argTypes: {
      theme: {
        name: 'Container colorway',
        control: { type: 'select', labels: themeLabels },
        options: themeOptions,
        table: { category: 'Appearance' },
      },
      themeVariation: {
        name: 'Colorway variation',
        control: { type: 'select', labels: { light: 'Light', dark: 'Dark' } },
        options: ['light', 'dark'],
        table: { category: 'Appearance' },
      },
    },
    args: { theme: 'cast-iron', themeVariation: 'light' },
  });
});

test('accepts labelled colorway controls with their own args and a shared condition', () => {
  const condition = { arg: 'showTheme', eq: true };

  expect(
    createContainerThemeControls({
      componentName: 'Card',
      themeArg: 'cardTheme',
      themeVariationArg: 'cardThemeVariation',
      condition,
    }),
  ).toStrictEqual({
    argTypes: {
      cardTheme: {
        name: 'Card Colorway',
        control: { type: 'select', labels: themeLabels },
        options: themeOptions,
        if: condition,
        table: { category: 'Appearance' },
      },
      cardThemeVariation: {
        name: 'Card Colorway Variation',
        control: { type: 'select', labels: { light: 'Light', dark: 'Dark' } },
        options: ['light', 'dark'],
        if: condition,
        table: { category: 'Appearance' },
      },
    },
    args: { cardTheme: 'cast-iron', cardThemeVariation: 'light' },
  });
});
