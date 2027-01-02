/**
 * @file Check portable drafts, legacy recovery, and malformed imports.
 */

import {
  createColorway,
  defaultSeeds,
} from '../../src/util/colorway-recipe.js';
import { exportBuilderCss } from '../../src/util/storybook-colorway-file.js';
import {
  exportDraft,
  importDraft,
} from '../../src/util/storybook-colorway-builder-transfer.js';

const settings = {
  name: 'canal',
  seeds: { ...defaultSeeds, primary: '#123abc' },
  overrides: { dark: { body: '100' }, light: { focus: '950' } },
};
const draft = createColorway(settings);
const css = exportBuilderCss(draft);

test('a saved draft, a colorway file and CSS restore the same editable inputs', () => {
  for (const source of [
    JSON.stringify({ version: 2, ...settings }),
    JSON.stringify(draft.file),
    css,
  ]) {
    expect(importDraft(source)).toEqual(settings);
  }
  const unfinished = { ...settings, name: '' };
  expect(importDraft(JSON.stringify({ version: 2, ...unfinished }))).toEqual(
    unfinished,
  );
  expect(css).toContain('/* Emulsify theme: canal (UI Kit ');
  expect(css).not.toContain(':root');
  expect(css).not.toContain('--pal-');
  expect(css).not.toContain('--ff-');
});

test('all four downloads use filenames that match their formats', async () => {
  const { createObjectURL, revokeObjectURL } = window.URL;
  const { click } = window.HTMLAnchorElement.prototype;
  const files = [];
  window.URL.createObjectURL = () => 'blob:test';
  window.URL.revokeObjectURL = () => {};
  window.HTMLAnchorElement.prototype.click = function () {
    files.push(this.download);
  };
  try {
    for (const format of ['tokens', 'css', 'figma', 'studio']) {
      expect(exportDraft(draft, format)).toBe(files.at(-1));
    }
    expect(files).toEqual([
      'canal.tokens.json',
      'canal.css',
      'figma-variables.zip',
      'tokens-studio.json',
    ]);
    expect(() => exportDraft(draft, 'unknown')).toThrow('format');
  } finally {
    await new Promise((resolve) => window.setTimeout(resolve, 0));
    window.URL.createObjectURL = createObjectURL;
    window.URL.revokeObjectURL = revokeObjectURL;
    window.HTMLAnchorElement.prototype.click = click;
  }
});

const legacy = {
  name: 'River Bank',
  version: 1,
  seeds: { brand: '#245', support: '#123456' },
  overrides: {
    '--pal-accent-300': '#0f0',
    '--pal-accent-600': '#abc',
    '--pal-error': '#123',
  },
  colorways: [
    { source: 'sea-salt', name: 'sea-salt' },
    {
      source: 'sea-salt',
      name: 'night-sky',
      light: { link: '--pal-brand-800', secondary: '--pal-accent-600' },
    },
  ],
};
test('the previous draft converts one new mapping, the brand seed and nearest palette edit', () => {
  const overlay = { $extensions: { 'org.emulsify': { builder: legacy } } };
  for (const saved of [legacy, overlay]) {
    const restored = importDraft(JSON.stringify(saved));
    expect(restored).toEqual({
      name: 'night-sky',
      seeds: {
        ...defaultSeeds,
        primary: '#224455',
        accent: '#aabbcc',
        support: '#123456',
        secondary: '#aabbcc',
      },
      overrides: { light: { link: '800' } },
      notice: expect.stringContaining('Converted'),
    });
    expect(createColorway(restored).name).toBe('night-sky');
  }
});

test('early theme-builder CSS restores colors only', () => {
  const { colorways, ...metadata } = legacy;
  const saved = {
    ...metadata,
    sectionThemes: colorways.slice(0, 1),
    spacingScale: 1.2,
    overrides: { '--space-16': '2rem', '--pal-brand-600': '#ffffff' },
  };
  const restored = importDraft(
    [
      '/* Emulsify theme: River Bank (UI Kit 2.0.0) */',
      '/* emulsify-theme-builder: ' + JSON.stringify(saved) + ' */',
      ':root { --pal-brand-600: #ffffff; }',
    ].join('\n'),
  );
  expect(restored.name).toBe('river-bank');
  expect(restored.seeds.primary).toBe('#224455');
  expect(restored.overrides).toEqual({});
  expect(restored).not.toHaveProperty('spacingScale');
});

test.each([
  ['{', /Invalid JSON/],
  ['{}', /Choose a colorway/],
  [css + css, /Choose a CSS/],
  [
    css.replace('--clr-body:', '--clr-body: red; --clr-body:'),
    /Duplicate declaration/,
  ],
  [css.replace(/--clr-body: [^;]+;/u, '--clr-body: red;'), /CSS differs/],
  [JSON.stringify({ ...draft.file, dark: {} }), /colors differ/],
  [JSON.stringify({ version: 1, preset: 'retired' }), /presets are retired/],
  [JSON.stringify({ ...legacy, sectionThemes: [] }), /Keep only colorways/],
  [
    JSON.stringify({ ...legacy, overrides: { '--ff-body': 'serif' } }),
    /Unknown Colorway Builder token/,
  ],
  [
    JSON.stringify({
      ...settings,
      version: 2,
      overrides: { dark: { background: '12345' } },
    }),
    /valid step/,
  ],
  [
    JSON.stringify({
      ...settings,
      version: 2,
      seeds: { ...defaultSeeds, primary: 'url(x)' },
    }),
    /opaque CSS color/,
  ],
])('rejects mismatched or unreadable settings (%#)', (source, expected) => {
  expect(() => importDraft(source)).toThrow(expected);
});
