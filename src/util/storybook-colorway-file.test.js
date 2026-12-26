/**
 * @file Checks Colorway Builder transfers, storage and the tab preview.
 */

import tokens from '../base/tokens/tokens.json' with { type: 'json' };
import {
  exportBuilderCss,
  exportBuilderOverlay,
  importBuilderColorway,
  readBuilderSettings,
  readColorwayPreview,
  saveBuilderSettings,
  setColorwayPreview,
} from './storybook-colorway-file.js';
import { createStorybookTheming } from './storybook-theming.js';
import { normalizeColorwaySettings } from './colorway-builder-state.js';
import { editableColorways } from './colorway-builder-mappings.js';

const settings = {
  name: 'River $&',
  seeds: { brand: '#224488' },
  overrides: { '--pal-brand-800': '#224488' },
};

const skins = {
  activeSkin: 'classic',
  skins: [{ name: 'classic', label: 'Classic' }],
};

test('exports and restores only the builder’s colour settings', () => {
  const expected = normalizeColorwaySettings(settings, tokens);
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
  expect(importBuilderColorway(css, tokens)).toEqual(expected);
  expect(importBuilderColorway(json, tokens)).toEqual(expected);
});

test('restores only color from a draft saved before Skin Settings', () => {
  const sameOrigin = { pathname: '/storybook/iframe.html' };
  const metadata = JSON.stringify({
    version: 1,
    ...settings,
    spacingScale: 1.25,
    overrides: { ...settings.overrides, '--content-width': '56rem' },
    hooks: { root: { '--cta-background-color': 'var(--clr-link)' } },
  });
  const saved = { getItem: () => metadata };
  const view = {
    location: sameOrigin,
    localStorage: saved,
    sessionStorage: saved,
  };
  const expected = normalizeColorwaySettings(settings, tokens);
  const notices = [];
  expect(
    readBuilderSettings(view, tokens, (message) => notices.push(message)),
  ).toEqual(expected);
  expect(notices.join(' ')).toContain('Skin Settings');
  expect(readColorwayPreview(view, tokens)).toEqual(expected);
});

test('recovers saved palette values without relying on a retired sample registration', () => {
  const overlay = JSON.parse(exportBuilderOverlay(settings, tokens));
  const metadata = overlay.$extensions['org.emulsify'].builder;
  metadata.preset = 'retired';
  const expected = normalizeColorwaySettings(settings, tokens);
  const notices = [];
  expect(
    importBuilderColorway(JSON.stringify(overlay), tokens, (message) =>
      notices.push(message),
    ),
  ).toEqual(expected);
  expect(notices.join(' ')).toContain('custom draft');
  delete metadata.preset;
  metadata.spacingScale = 1;
  metadata.hooks = { root: { '--cta-color': 'var(--clr-heading)' } };
  expect(
    importBuilderColorway(JSON.stringify(overlay), tokens, (message) =>
      notices.push(message),
    ),
  ).toEqual(expected);
  expect(notices.join(' ')).toContain('Skin Settings');
  metadata.overrides['--unknown'] = 'bad';
  expect(() => importBuilderColorway(JSON.stringify(overlay), tokens)).toThrow(
    'Unknown Colorway Builder token',
  );
});

test('exports role edits in CSS and reserves colorway roster changes for the overlay', () => {
  const colorways = editableColorways({}, tokens);
  colorways[0].light = {
    focus: '--pal-brand-950',
    'highlight-text': '--pal-support-700',
  };
  const edited = {
    name: 'Woodland',
    seeds: { support: '#b0466e' },
    overrides: { '--pal-support-700': '#773049' },
    colorways,
  };
  const css = exportBuilderCss(edited, tokens, '2.0.0');
  for (const mode of ['light', 'dark']) {
    expect(css).toContain(
      `[data-component-colorway~="${tokens.defaultColorway}"][data-component-colorway~="${mode}"]`,
    );
  }
  expect(css).toContain('--clr-focus: var(--pal-brand-950);');
  expect(css).toContain('--clr-inverse-focus: var(--pal-brand-950);');
  expect(css).toContain('--pal-support-700: #773049;');
  expect(css).toContain('--clr-highlight-text: var(--pal-support-700);');
  expect(css).toContain(
    '--clr-inverse-highlight-text: var(--pal-support-700);',
  );
  expect(importBuilderColorway(css, tokens).colorways).toEqual(colorways);

  colorways[0].name = 'woodland';
  expect(() => exportBuilderCss(edited, tokens, '2.0.0')).toThrow(
    'Export the token overlay',
  );
  const overlay = exportBuilderOverlay(edited, tokens);
  expect(JSON.parse(overlay).colorways.woodland.light.focus.$value).toBe(
    '{palette.brand.950}',
  );
  const legacy = JSON.parse(overlay);
  const extension = legacy.$extensions['org.emulsify'];
  for (const group of [legacy, extension]) {
    group.themes = group.colorways;
    delete group.colorways;
  }
  extension.defaultTheme = extension.defaultColorway;
  delete extension.defaultColorway;
  extension.builder.sectionThemes = extension.builder.colorways;
  delete extension.builder.colorways;
  expect(
    importBuilderColorway(JSON.stringify(legacy), tokens).colorways,
  ).toEqual(colorways);
  legacy.themes.woodland.light.focus.$value = '{palette.white}';
  expect(() => importBuilderColorway(JSON.stringify(legacy), tokens)).toThrow(
    'declarations differ',
  );
  const definitions = JSON.parse(overlay);
  expect(definitions.palette.support['700'].$value).toBe('#773049');
  expect(definitions.colorways.woodland.light['highlight-text'].$value).toBe(
    '{palette.support.700}',
  );
  expect(importBuilderColorway(overlay, tokens).colorways).toEqual(colorways);
  expect(
    exportBuilderCss(edited, tokens, '2.0.0', { preview: true }),
  ).not.toContain('[data-component-colorway~="woodland"]');
});

test('converts a legacy selector and metadata only when they describe the same mappings', () => {
  const colorways = editableColorways({}, tokens);
  colorways[1].dark = { body: '--pal-neutral-200' };
  const draft = { name: 'Studio', colorways };
  const css = exportBuilderCss(draft, tokens, '2.0.0');
  const legacy = css
    .replaceAll('data-component-colorway', 'data-component-theme')
    .replace('emulsify-colorway-builder:', 'emulsify-theme-builder:')
    .replace('"colorways":', '"sectionThemes":');
  const notices = [];
  const migrated = importBuilderColorway(legacy, tokens, (message) =>
    notices.push(message),
  );
  expect(notices.join(' ')).toContain('legacy CSS');
  expect(exportBuilderCss(migrated, tokens, '2.0.0')).toBe(css);
  expect(css).toContain('emulsify-colorway-builder:');
  expect(css).not.toContain('data-component-theme');
  expect(css).not.toContain('cast-iron"]');
  expect(() =>
    importBuilderColorway(
      legacy.replace('var(--pal-neutral-200)', 'var(--pal-white)'),
      tokens,
    ),
  ).toThrow('declarations differ');
  expect(() =>
    importBuilderColorway(
      legacy.replace('data-component-theme', 'data-component-colorway'),
      tokens,
    ),
  ).toThrow('Unsupported theme selector');
  expect(() =>
    importBuilderColorway(
      legacy.replace('"sectionThemes":', '"colorways":[],"sectionThemes":'),
      tokens,
    ),
  ).toThrow('Keep only colorways');
  expect(() =>
    importBuilderColorway(
      css.replace('--clr-body:', '--clr-body: white; --clr-body:'),
      tokens,
    ),
  ).toThrow('Duplicate declaration');
});

test('loads a legacy draft and tab preview, while clearing only the preview across reloads', () => {
  const directory = '/legacy/';
  const key = 'emulsify:theme-builder:' + directory;
  const current = 'emulsify:colorway-builder:' + directory;
  const sectionThemes = editableColorways({}, tokens);
  sectionThemes[1].dark = { body: '--pal-neutral-200' };
  const saved = JSON.stringify({ version: 1, ...settings, sectionThemes });
  const view = {
    location: { pathname: directory + 'iframe.html' },
    Event,
    dispatchEvent: () => {},
    localStorage: window.localStorage,
    sessionStorage: window.sessionStorage,
  };
  view.localStorage.setItem(key, saved);
  view.sessionStorage.setItem(key + ':preview', saved);
  const expected = normalizeColorwaySettings(
    { ...settings, colorways: sectionThemes },
    tokens,
  );
  const notices = [];
  expect(
    readBuilderSettings(view, tokens, (message) => notices.push(message)),
  ).toEqual(expected);
  expect(notices.join(' ')).toContain('custom draft');
  expect(readColorwayPreview(view, tokens)).toEqual(expected);
  setColorwayPreview(view, undefined, tokens);
  expect(readColorwayPreview({ ...view }, tokens)).toBeUndefined();
  expect(readBuilderSettings({ ...view }, tokens)).toEqual(expected);
  saveBuilderSettings(view, settings, tokens);
  expect(readBuilderSettings({ ...view }, tokens)).toEqual(
    normalizeColorwaySettings(settings, tokens),
  );
  view.localStorage.removeItem(key);
  view.localStorage.removeItem(current);
});

test.each([
  ['{', /Import a valid file/],
  [
    JSON.stringify({ version: 1, preset: 'retired' }),
    /retired.*actual palette values/,
  ],
  [
    JSON.stringify({
      version: 1,
      sectionThemes: [{ name: 'custom', source: 'absent' }],
    }),
    /absent.*rebuild/,
  ],
  [
    JSON.stringify({ version: 1, overrides: { '--pal-invalid': 'red' } }),
    /Unknown Colorway Builder token/,
  ],
  [
    JSON.stringify({ version: 1, unknown: true }),
    /Unknown Colorway Builder setting/,
  ],
])(
  'ignores an invalid saved draft and preview with recovery instructions (%s)',
  (input, expected) => {
    const storage = { getItem: () => input };
    const view = {
      location: window.location,
      localStorage: storage,
      sessionStorage: storage,
    };
    const warnings = [];
    const report = (message) => warnings.push(message);
    expect(readBuilderSettings(view, tokens, report)).toBeUndefined();
    expect(readColorwayPreview(view, tokens, report)).toBeUndefined();
    expect(warnings).toHaveLength(2);
    for (const message of warnings) expect(message).toMatch(expected);
  },
);

test('rejects unsafe settings and edited declarations before import', () => {
  expect(() => importBuilderColorway('{', tokens)).toThrow('Invalid JSON');
  const css = exportBuilderCss(settings, tokens, '2.0.0');
  expect(() =>
    importBuilderColorway(
      css.replace(/(--pal-brand-\d+: )#[\da-f]{6}/u, '$1#010203'),
      tokens,
    ),
  ).toThrow('The theme declarations differ from the saved builder settings.');
  const overlay = JSON.parse(exportBuilderOverlay(settings, tokens));
  overlay.$extensions['org.emulsify'].builder.overrides['--ff-heading'] =
    'url(https://example.invalid/font)';
  expect(() => importBuilderColorway(JSON.stringify(overlay), tokens)).toThrow(
    'Unknown Colorway Builder token --ff-heading.',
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
    normalizeColorwaySettings(settings, tokens),
  );
});

test('applies a tab snapshot across stories and clears it without resetting the draft', () => {
  const {
    decorators: [decorate],
  } = createStorybookTheming({ skins });
  const context = { globals: { colorway: 'sea-salt', skin: 'classic' } };
  /** Returns a fixture without additional preview markup. @returns {null} Empty story. */
  const story = () => null;
  const reopenedPreview = {
    location: window.location,
    sessionStorage: window.sessionStorage,
  };

  decorate(story, context);
  setColorwayPreview(window, settings, tokens);
  expect(readColorwayPreview(reopenedPreview, tokens)).toEqual(
    normalizeColorwaySettings(settings, tokens),
  );
  const edited = { ...settings, overrides: { '--pal-brand-800': '#335599' } };
  saveBuilderSettings(window, edited, tokens);
  decorate(story, context);
  expect(
    document.head.querySelector('[data-emulsify-colorway-preview]').textContent,
  ).toContain('--pal-brand-800: #224488');

  setColorwayPreview(window, undefined, tokens);
  expect(readColorwayPreview(reopenedPreview, tokens)).toBeUndefined();
  expect(readBuilderSettings(window, tokens)).toEqual(
    normalizeColorwaySettings(edited, tokens),
  );
  expect(
    document.head.querySelector('[data-emulsify-colorway-preview]'),
  ).toBeNull();
});
