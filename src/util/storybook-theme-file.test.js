/**
 * @file Checks Theme Builder transfers, storage, and the Custom preview.
 */

import tokens from '../base/tokens/tokens.json' with { type: 'json' };
import {
  exportBuilderCss,
  exportBuilderOverlay,
  importBuilderTheme,
  readBuilderSettings,
  saveBuilderSettings,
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

test('restores edited builder settings from both exports', () => {
  const expected = normalizeThemeSettings(settings, tokens);
  const css = exportBuilderCss(settings, tokens, '2.0.0');
  const json = exportBuilderOverlay(settings, tokens);
  expect(css).toContain('/* Emulsify theme: River $& (UI Kit 2.0.0) */');
  expect(css).toContain('--content-width: 56rem;');
  expect(css).not.toContain('--r-sm:');
  const overlay = JSON.parse(json);
  expect(overlay['content-width'].default.$value).toBe('56rem');
  expect(overlay.space.section.$value).toBe('{space.48}');
  expect(importBuilderTheme(css, tokens)).toEqual(expected);
  expect(importBuilderTheme(json, tokens)).toEqual(expected);
});

test('rejects unsafe settings and edited declarations before import', () => {
  const css = exportBuilderCss(settings, tokens, '2.0.0');
  expect(() =>
    importBuilderTheme(css.replace('56rem;', '20rem;'), tokens),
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
    Custom: project,
  });
  const [decorate] = decorators;
  /** Returns the fixture story content. @returns {string} Fixture text. */
  const story = () => 'preview';
  const globals = { brand: 'custom', skin: 'emulsify' };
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
