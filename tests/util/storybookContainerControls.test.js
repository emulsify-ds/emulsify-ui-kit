/**
 * @file Tests Container width controls and render-time colorway globals.
 */

import { createContainerWidthControls } from '../../src/util/storybookContainerControls.js';

import {
  colorwayChoices,
  installedColorways,
} from '../../src/util/storybook-colorways.js';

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

test('uses the installed order and labels without making colors story args', () => {
  expect(installedColorways.items).toEqual([
    { value: 'cast-iron', title: 'Cast Iron' },
    { value: 'sea-salt', title: 'Sea Salt' },
    { value: 'blue-plate', title: 'Blue Plate' },
    { value: 'pilot-light', title: 'Pilot Light' },
  ]);
  const args = { width: 'wide', colorway: 'other', colorwayVariation: 'light' };
  expect(
    installedColorways.context(args, {
      globals: { colorway: 'pilot-light', colorwayVariation: 'dark' },
    }),
  ).toEqual({
    width: 'wide',
    colorway: 'pilot-light',
    colorwayVariation: 'dark',
  });
  expect(args.colorway).toBe('other');
});

test('resolves stale links against the installed default, including a custom roster', () => {
  const partial = colorwayChoices({
    colorways: {
      'sea-salt': { label: 'Sea Salt' },
      studio: { label: 'Project colors' },
    },
    defaultColorway: 'studio',
  });
  expect(partial.selected).toEqual({
    value: 'studio',
    title: 'Project colors',
  });
  expect(
    partial.context(
      {},
      { globals: { colorway: 'cast-iron', colorwayVariation: 'retired' } },
    ),
  ).toEqual({ colorway: 'studio', colorwayVariation: 'light' });
  expect(
    partial.context({}, { globals: { colorway: 'sea-salt' } }).colorway,
  ).toBe('sea-salt');
  expect(
    colorwayChoices({ colorways: { studio: { label: 'Studio' } } }).selected
      .value,
  ).toBe('studio');
});

test('System is the only choice without a roster and receives variation alone', () => {
  const empty = colorwayChoices({ colorways: {} });
  expect(empty.items).toEqual([{ value: 'system', title: 'System' }]);
  expect(
    empty.context(
      {},
      { globals: { colorway: 'sea-salt', colorwayVariation: 'dark' } },
    ),
  ).toEqual({ colorway: null, colorwayVariation: 'dark' });
});
