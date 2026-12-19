/**
 * @file Checks the builder's Container Colorways and exported role mappings.
 */

import tokens from '../base/tokens/tokens.json' with { type: 'json' };
import {
  editableColorways,
  hasColorwayTopologyChange,
  normalizeColorways,
  resolvedColorways,
  colorwayLabel,
  colorwayCss,
  colorwayOverlay,
} from './colorway-builder-mappings.js';

test('keeps an unchanged roster out of a saved draft', () => {
  const entries = editableColorways({}, tokens);
  expect(normalizeColorways(entries, tokens)).toBeUndefined();
  expect(hasColorwayTopologyChange({ colorways: entries }, tokens)).toBe(false);
  expect(resolvedColorways({}, tokens).roleValues).toEqual(
    tokens.colorwayRoleValues,
  );
});

test('reflects the installed order, labels and default in a subset and falls back to System when empty', () => {
  const subset = {
    ...tokens,
    colorways: {
      'sea-salt': tokens.colorways['sea-salt'],
      'night-sky': { ...tokens.colorways['blue-plate'], label: 'Midnight' },
    },
    colorwayRoleValues: {
      'sea-salt': tokens.colorwayRoleValues['sea-salt'],
      'night-sky': tokens.colorwayRoleValues['blue-plate'],
    },
    defaultColorway: 'night-sky',
  };
  expect(resolvedColorways({}, subset)).toEqual({
    colorways: ['sea-salt', 'night-sky'],
    defaultColorway: 'night-sky',
    roleValues: subset.colorwayRoleValues,
  });
  expect(colorwayLabel('night-sky', subset)).toBe('Midnight');
  expect(colorwayLabel('draft-only', subset)).toBe('Draft Only');
  expect(colorwayLabel('layer-1')).toBe('Layer 1');
  const empty = { colorways: {}, defaultColorway: '', colorwayRoleValues: {} };
  expect(resolvedColorways({}, empty)).toEqual({
    colorways: [],
    defaultColorway: '',
    roleValues: {},
  });
  expect(colorwayCss({}, empty)).toEqual({});
});

test('rejects unavailable palette steps, illegal names and an empty roster', () => {
  expect(() => normalizeColorways([], tokens)).toThrow('Keep at least one');
  expect(() =>
    normalizeColorways([{ name: 'dark', source: 'cast-iron' }], tokens),
  ).toThrow('lowercase slug');
  const source = { name: 'forge', source: 'cast-iron' };
  expect(() => normalizeColorways([source, source], tokens)).toThrow(
    'already exists',
  );
  expect(() =>
    normalizeColorways([{ ...source, inverse: {} }], tokens),
  ).toThrow('Use light or dark');
  expect(() =>
    normalizeColorways([{ ...source, source: 'retired' }], tokens),
  ).toThrow(/retired.*installed Container Colorway/);
  expect(() =>
    normalizeColorways(
      [{ name: 'forge', source: 'cast-iron', light: { body: '--pal-typo' } }],
      tokens,
    ),
  ).toThrow('Choose a palette color for forge light body');
});

test('mirrors a remap in the opposite CSS variation and writes only the changed DTCG role', () => {
  const entries = editableColorways({}, tokens);
  entries[0].light = { body: '--pal-brand-1000' };
  const colorways = normalizeColorways(entries, tokens);
  const settings = { colorways };
  expect(hasColorwayTopologyChange(settings, tokens)).toBe(false);
  expect(colorwayCss(settings, tokens)).toEqual({
    'cast-iron': {
      light: { '--clr-body': 'var(--pal-brand-1000)' },
      dark: { '--clr-inverse-body': 'var(--pal-brand-1000)' },
    },
  });
  expect(colorwayOverlay(settings, tokens).colorways).toEqual({
    'cast-iron': {
      light: { body: { $value: '{palette.brand.1000}', $type: 'color' } },
    },
  });
});

test('exports complete inherited roles for renamed and added colorways', () => {
  const colorways = normalizeColorways(
    [
      { name: 'forge', source: 'cast-iron' },
      { name: 'blue-plate', source: 'blue-plate' },
      { name: 'grove', source: 'sea-salt', dark: { focus: '--pal-white' } },
    ],
    tokens,
  );
  const settings = { colorways };
  expect(hasColorwayTopologyChange(settings, tokens)).toBe(true);
  expect(colorwayCss(settings, tokens)).toEqual({});
  const overlay = colorwayOverlay(settings, tokens);
  expect(overlay.defaultColorway).toBe('forge');
  expect(overlay.colorwayNames).toEqual(['forge', 'blue-plate', 'grove']);
  expect(Object.keys(overlay.colorways.forge.light)).toEqual(
    Object.keys(tokens.colorways['cast-iron'].light),
  );
  expect(overlay.colorways.forge.light.texture.$value).toBe(
    tokens.colorways['cast-iron'].light.texture,
  );
  expect(overlay.colorways.grove.dark.focus.$value).toBe('{palette.white}');
  expect(
    colorwayOverlay(
      { colorways: [{ name: 'pilot-light', source: 'pilot-light' }] },
      tokens,
    ).defaultColorway,
  ).toBe('pilot-light');
});
