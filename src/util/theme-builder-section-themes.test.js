/**
 * @file Checks the builder's section theme roster and exported role mappings.
 */

import tokens from '../base/tokens/tokens.json' with { type: 'json' };
import {
  editableSectionThemes,
  hasSectionThemeTopologyChange,
  normalizeSectionThemes,
  resolvedSectionThemes,
  sectionThemeCss,
  sectionThemeOverlay,
} from './theme-builder-section-themes.js';

test('keeps an unchanged roster out of a saved draft', () => {
  const entries = editableSectionThemes({}, tokens);
  expect(normalizeSectionThemes(entries, tokens)).toBeUndefined();
  expect(
    hasSectionThemeTopologyChange({ sectionThemes: entries }, tokens),
  ).toBe(false);
  expect(resolvedSectionThemes({}, tokens).roleValues).toEqual(
    tokens.themeRoleValues,
  );
});

test('rejects unavailable palette steps, illegal names and an empty roster', () => {
  expect(() => normalizeSectionThemes([], tokens)).toThrow('Keep at least one');
  expect(() =>
    normalizeSectionThemes([{ name: 'dark', source: 'cast-iron' }], tokens),
  ).toThrow('lowercase slug');
  expect(() =>
    normalizeSectionThemes(
      [{ name: 'forge', source: 'cast-iron', light: { body: '--pal-typo' } }],
      tokens,
    ),
  ).toThrow('Choose a palette color for forge light body');
});

test('mirrors a remap in the opposite CSS variation and writes only the changed DTCG role', () => {
  const entries = editableSectionThemes({}, tokens);
  entries[0].light = { body: '--pal-brand-1000' };
  const sectionThemes = normalizeSectionThemes(entries, tokens);
  const settings = { sectionThemes };
  expect(hasSectionThemeTopologyChange(settings, tokens)).toBe(false);
  expect(sectionThemeCss(settings, tokens)).toEqual({
    'cast-iron': {
      light: { '--clr-body': 'var(--pal-brand-1000)' },
      dark: { '--clr-inverse-body': 'var(--pal-brand-1000)' },
    },
  });
  expect(sectionThemeOverlay(settings, tokens).themes).toEqual({
    'cast-iron': {
      light: { body: { $value: '{palette.brand.1000}', $type: 'color' } },
    },
  });
});

test('exports complete inherited roles for renamed and added themes', () => {
  const sectionThemes = normalizeSectionThemes(
    [
      { name: 'forge', source: 'cast-iron' },
      { name: 'blue-plate', source: 'blue-plate' },
      { name: 'grove', source: 'sea-salt', dark: { focus: '--pal-white' } },
    ],
    tokens,
  );
  const settings = { sectionThemes };
  expect(hasSectionThemeTopologyChange(settings, tokens)).toBe(true);
  expect(sectionThemeCss(settings, tokens)).toEqual({});
  const overlay = sectionThemeOverlay(settings, tokens);
  expect(overlay.defaultTheme).toBe('forge');
  expect(overlay.themeNames).toEqual(['forge', 'blue-plate', 'grove']);
  expect(Object.keys(overlay.themes.forge.light)).toEqual(
    Object.keys(tokens.themes['cast-iron'].light),
  );
  expect(overlay.themes.forge.light.texture.$value).toBe(
    tokens.themes['cast-iron'].light.texture,
  );
  expect(overlay.themes.grove.dark.focus.$value).toBe('{palette.white}');
  expect(
    sectionThemeOverlay(
      { sectionThemes: [{ name: 'pilot-light', source: 'pilot-light' }] },
      tokens,
    ).defaultTheme,
  ).toBe('pilot-light');
});
