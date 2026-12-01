/**
 * @file Tests legacy and component-specific Container controls.
 */

import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../src/util/storybookContainerControls.js';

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

test('preserves theme controls and args for existing stories', () => {
  expect(createContainerThemeControls()).toStrictEqual({
    argTypes: {
      theme: {
        name: 'Container theme',
        control: 'select',
        options: ['default'],
        table: { category: 'Appearance' },
      },
      themeVariation: {
        name: 'Theme variation',
        control: 'select',
        options: ['light', 'dark'],
        table: { category: 'Appearance' },
      },
    },
    args: { theme: 'default', themeVariation: 'light' },
  });
});

test('accepts labelled theme controls with their own args and a shared condition', () => {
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
        name: 'Card Theme',
        control: { type: 'select', labels: { default: 'Default' } },
        options: ['default'],
        if: condition,
        table: { category: 'Appearance' },
      },
      cardThemeVariation: {
        name: 'Card Theme Variation',
        control: { type: 'select', labels: { light: 'Light', dark: 'Dark' } },
        options: ['light', 'dark'],
        if: condition,
        table: { category: 'Appearance' },
      },
    },
    args: { cardTheme: 'default', cardThemeVariation: 'light' },
  });
});
