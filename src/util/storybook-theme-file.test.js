/**
 * @file Checks Theme Builder transfers, storage, and the Custom preview.
 */

import tokens from '../base/tokens/tokens.json' with { type: 'json' };
import {
  exportBuilderCss,
  exportBuilderOverlay,
  importBuilderTheme,
  readBuilderSettings,
  readThemePreview,
  saveBuilderSettings,
  setThemePreview,
} from './storybook-theme-file.js';
import { createStorybookTheming } from './storybook-theming.js';
import { normalizeThemeSettings } from './theme-builder-state.js';

const settings = {
  name: 'River $&',
  seeds: { brand: '#224488' },
  spacingScale: 1.25,
  overrides: {
    '--content-width': '56rem',
    '--ff-heading': 'Source Serif 4, Georgia, serif',
    '--mo-duration': '500ms',
    '--mo-easing': 'cubic-bezier(0.2, 0, 0.2, 1)',
    '--r-md': '0',
    '--space-section': 'var(--space-48)',
  },
};

const skins = {
  activeSkin: 'classic',
  skins: [{ name: 'classic', label: 'Classic' }],
};

test('exports and restores only the builder’s colour settings', () => {
  const expected = normalizeThemeSettings(
    { name: settings.name, seeds: settings.seeds },
    tokens,
  );
  const css = exportBuilderCss(settings, tokens, '2.0.0');
  const json = exportBuilderOverlay(settings, tokens);
  expect(css).toContain('/* Emulsify theme: River $& (UI Kit 2.0.0) */');
  for (const token of [
    '--content-width',
    '--ff-heading',
    '--mo-duration',
    '--mo-easing',
    '--r-md',
    '--space-section',
    'spacingScale',
  ]) {
    expect(css).not.toContain(token);
    expect(json).not.toContain(token);
  }
  const overlay = JSON.parse(json);
  expect(Object.keys(overlay)).toEqual(['palette', '$extensions']);
  expect(importBuilderTheme(css, tokens)).toEqual(expected);
  expect(importBuilderTheme(json, tokens)).toEqual(expected);
});

test('previews root and scoped component hooks without exporting them', () => {
  const draft = {
    name: 'Studio',
    hooks: {
      root: { '--cta-background-color': 'var(--pal-brand-800)' },
      themes: { 'sea-salt': { dark: { '--cta-background-color': '#225544' } } },
    },
  };
  const css = exportBuilderCss(draft, tokens, '2.0.0');
  const overlay = exportBuilderOverlay(draft, tokens);
  const preview = exportBuilderCss(draft, tokens, '2.0.0', { preview: true });
  expect(preview).toContain('--cta-background-color: var(--pal-brand-800);');
  expect(preview).toContain(
    '[data-component-theme~="sea-salt"][data-component-theme~="dark"] {\n  --cta-background-color: #225544;',
  );
  for (const output of [css, overlay]) {
    expect(output).not.toContain('--cta-background-color');
    expect(importBuilderTheme(output, tokens).hooks).toBeUndefined();
  }
  draft.hooks.root['--cta-background-color'] =
    'url(https://example.invalid/demo)';
  expect(() => exportBuilderCss(draft, tokens, '2.0.0')).toThrow(
    'without asset URLs',
  );
});

test('exports role edits in CSS and reserves theme roster changes for the overlay', () => {
  const sectionThemes = [];
  for (const name of Object.keys(tokens.themes))
    sectionThemes.push({ name, source: name });
  sectionThemes[0].light = { focus: '--pal-brand-950' };
  const edited = { name: 'Woodland', sectionThemes };
  const css = exportBuilderCss(edited, tokens, '2.0.0');
  expect(css).toContain('--clr-focus: var(--pal-brand-950);');
  expect(css).toContain('--clr-inverse-focus: var(--pal-brand-950);');
  expect(importBuilderTheme(css, tokens).sectionThemes).toEqual(sectionThemes);

  sectionThemes[0].name = 'woodland';
  expect(() => exportBuilderCss(edited, tokens, '2.0.0')).toThrow(
    'Export the token overlay',
  );
  const overlay = exportBuilderOverlay(edited, tokens);
  expect(JSON.parse(overlay).themes.woodland.light.focus.$value).toBe(
    '{palette.brand.950}',
  );
  expect(importBuilderTheme(overlay, tokens).sectionThemes).toEqual(
    sectionThemes,
  );
  expect(
    exportBuilderCss(edited, tokens, '2.0.0', { preview: true }),
  ).not.toContain('[data-component-theme~="woodland"]');
});

test('rejects unsafe settings and edited declarations before import', () => {
  const css = exportBuilderCss(settings, tokens, '2.0.0');
  expect(() =>
    importBuilderTheme(
      css.replace(/(--pal-brand-\d+: )#[\da-f]{6}/u, '$1#010203'),
      tokens,
    ),
  ).toThrow('The theme declarations differ from the saved builder settings.');
  const overlay = JSON.parse(exportBuilderOverlay(settings, tokens));
  overlay.$extensions['org.emulsify'].builder.overrides['--ff-heading'] =
    'url(https://example.invalid/font)';
  expect(() => importBuilderTheme(JSON.stringify(overlay), tokens)).toThrow(
    'Enter a valid value for --ff-heading.',
  );
});

test('keeps the draft in memory when storage is unavailable', () => {
  const view = new EventTarget();
  Object.assign(view, {
    Event,
    location: { pathname: '/storybook/iframe.html' },
  });
  Object.defineProperty(view, 'localStorage', {
    /** Simulates storage disabled by the preview host. */
    get() {
      throw new Error('Storage disabled');
    },
  });
  expect(readBuilderSettings(view, tokens)).toBeUndefined();
  saveBuilderSettings(view, settings, tokens);
  expect(readBuilderSettings(view, tokens)).toEqual(
    normalizeThemeSettings(settings, tokens),
  );
});

test('updates the Custom toolbar brand and retains a configured project brand', () => {
  const project = ':root { --pal-brand-400: #252525; }';
  const { globalTypes, decorators } = createStorybookTheming({
    brands: { Custom: project },
    skins,
  });
  const [decorate] = decorators;
  /** Returns the fixture story content. @returns {string} Fixture text. */
  const story = () => 'preview';
  const globals = { brand: 'custom', skin: 'classic' };
  expect(globalTypes.brand.toolbar.items).toContainEqual({
    value: 'custom-project',
    title: 'Custom (Project)',
  });
  expect(decorate(story, { globals })).toBe('preview');
  expect(
    document.head.querySelector('[data-emulsify-brand="custom"]').textContent,
  ).toBe(project);

  saveBuilderSettings(window, settings, tokens);
  expect(
    document.head.querySelector('[data-emulsify-brand="custom"]').textContent,
  ).toContain('--content-width: 56rem');
  decorate(story, { globals: { ...globals, brand: 'custom-project' } });
  expect(
    document.head.querySelector('[data-emulsify-brand="custom-project"]')
      .textContent,
  ).toBe(project);
});

test('applies a tab snapshot across stories and clears it without resetting the draft', () => {
  const basil = ':root { --pal-brand-400: #252525; }';
  const {
    decorators: [decorate],
  } = createStorybookTheming({ brands: { Basil: basil }, skins });
  const context = { globals: { brand: 'basil', skin: 'classic' } };
  /** Returns a fixture without additional preview markup. @returns {null} Empty story. */
  const story = () => null;
  const reopenedPreview = {
    location: window.location,
    sessionStorage: window.sessionStorage,
  };

  decorate(story, context);
  setThemePreview(window, settings, tokens);
  expect(readThemePreview(reopenedPreview, tokens)).toEqual(
    normalizeThemeSettings(settings, tokens),
  );
  const edited = { ...settings, overrides: { '--content-width': '60rem' } };
  saveBuilderSettings(window, edited, tokens);
  decorate(story, context);
  expect(
    document.head.querySelector('[data-emulsify-brand="theme-builder-preview"]')
      .textContent,
  ).toContain('--content-width: 56rem');

  setThemePreview(window, undefined, tokens);
  expect(readThemePreview(reopenedPreview, tokens)).toBeUndefined();
  expect(readBuilderSettings(window, tokens)).toEqual(
    normalizeThemeSettings(edited, tokens),
  );
  expect(
    document.head.querySelector('[data-emulsify-brand="basil"]').textContent,
  ).toBe(basil);
});
