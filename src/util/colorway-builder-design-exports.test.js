/**
 * @file Checks Figma and Tokens Studio exports from an edited colorway.
 * @jest-environment node
 */

import tokens from '../base/tokens/tokens.json' with { type: 'json' };
import {
  exportFigmaVariables,
  exportTokensStudio,
} from './colorway-builder-design-exports.js';
import { resolveBuilderDesignColorway } from './colorway-builder-design-model.js';

/**
 * Exercise exports with colorway aliases, real alpha tints, and changed tokens.
 *
 * @returns {object} Resolved properties and explicit palette provenance.
 */
function editedColorway() {
  return resolveBuilderDesignColorway(
    {
      overrides: {
        '--pal-brand-800': '#265d2d',
        '--pal-brand-850': '#265d2d',
        '--pal-support-400': '#ce859c',
      },
      colorways: [
        {
          name: 'cast-iron',
          source: 'cast-iron',
          light: { link: '--pal-brand-850', highlight: '--pal-support-400' },
        },
        { name: 'sea-salt', source: 'sea-salt' },
        { name: 'blue-plate', source: 'blue-plate' },
        { name: 'pilot-light', source: 'pilot-light' },
      ],
    },
    tokens,
  );
}

/**
 * Read text files from ZIP local headers and check the store method.
 *
 * @param {Uint8Array} bytes - Exported ZIP data.
 * @returns {object} Text files keyed by archive path.
 */
function storedFiles(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder();
  const files = {};
  let offset = 0;
  while (view.getUint32(offset, true) === 0x04034b50) {
    expect(view.getUint16(offset + 8, true)).toBe(0);
    const length = view.getUint32(offset + 18, true);
    const nameStart = offset + 30;
    const nameEnd = nameStart + view.getUint16(offset + 26, true);
    const contentStart = nameEnd + view.getUint16(offset + 28, true);
    offset = contentStart + length;
    const name = decoder.decode(bytes.subarray(nameStart, nameEnd));
    files[name] = decoder.decode(bytes.subarray(contentStart, offset));
  }
  return files;
}

test('Figma exports only the palette and each color role mode', () => {
  const files = storedFiles(exportFigmaVariables(tokens, editedColorway()));
  expect(files['README.md']).toContain('Import Palette before Roles');
  expect(Object.keys(files)).toHaveLength(10);
  const palette = JSON.parse(files['Palette/Default.json']);
  const light = JSON.parse(files['Roles/cast-iron-light.json']);
  const dark = JSON.parse(files['Roles/cast-iron-dark.json']);
  expect(palette['pal-brand-800'].$value).toEqual({
    colorSpace: 'srgb',
    components: [38 / 255, 93 / 255, 45 / 255],
    alpha: 1,
    hex: '#265d2d',
  });
  expect(light['clr-link']).toMatchObject({
    $type: 'color',
    $value: palette['pal-brand-800'].$value,
    $extensions: {
      'com.figma.aliasData': {
        targetVariableSetName: 'Palette',
        targetVariableName: 'pal-brand-850',
      },
    },
  });
  expect(palette['pal-support-400'].$value.hex).toBe('#ce859c');
  expect(light['clr-highlight']).toMatchObject({
    $value: palette['pal-support-400'].$value,
    $extensions: {
      'com.figma.aliasData': { targetVariableName: 'pal-support-400' },
    },
  });
  expect(dark['clr-inverse-highlight'].$value).toEqual(
    light['clr-highlight'].$value,
  );
  expect(dark['clr-link'].$value).toEqual(palette['pal-brand-300'].$value);
  expect(light['clr-layer'].$value).toEqual(light['clr-layer-1'].$value);
  expect(light['clr-field'].$value).toEqual(light['clr-field-1'].$value);
  expect(light['clr-inverse-link'].$value).toEqual(dark['clr-link'].$value);
  expect(light).not.toHaveProperty('clr-scheme');
  expect(light).not.toHaveProperty('clr-inverse-scheme');
  expect(light['clr-texture'].$value).toMatchObject({
    alpha: 0.2,
    hex: '#009fe4',
  });
  expect(light['clr-texture']).not.toHaveProperty('$extensions');
  expect(Object.values(palette).every(({ $type }) => $type === 'color')).toBe(
    true,
  );
  expect(Object.values(light).every(({ $type }) => $type === 'color')).toBe(
    true,
  );

  const namesAndTypes = Object.entries(light).map(([name, token]) => [
    name,
    token.$type,
  ]);
  for (const [file, content] of Object.entries(files)) {
    if (!file.startsWith('Roles/')) continue;
    expect(
      Object.entries(JSON.parse(content)).map(([name, token]) => [
        name,
        token.$type,
      ]),
    ).toEqual(namesAndTypes);
  }
});

test('Tokens Studio exports only palette and color role sets in lookup order', () => {
  const { $themes, $metadata, ...sets } = JSON.parse(
    exportTokensStudio(tokens, editedColorway()),
  );
  expect($metadata.tokenSetOrder).toEqual(Object.keys(sets));
  expect($themes).toHaveLength(8);
  for (const mode of $themes) {
    const set = `roles/${mode.id}`;
    expect(mode.selectedTokenSets).toEqual({
      palette: 'source',
      [set]: 'enabled',
    });
    expect(sets[set]['clr-link'].$type).toBe('color');
  }
  expect(Object.keys(sets)).toEqual([
    'palette',
    ...$themes.map(({ id }) => `roles/${id}`),
  ]);
  expect(sets.palette['pal-brand-800'].$value).toBe('#265d2d');
  expect(sets.palette['pal-support-400'].$value).toBe('#ce859c');
  expect(sets['roles/cast-iron-light']['clr-highlight'].$value).toBe(
    '{pal-support-400}',
  );
  expect(sets['roles/cast-iron-dark']['clr-inverse-highlight'].$value).toBe(
    '{pal-support-400}',
  );
  expect(sets['roles/cast-iron-light']['clr-link'].$value).toBe(
    '{pal-brand-850}',
  );
  expect(sets['roles/cast-iron-light']['clr-layer'].$value).toBe(
    sets['roles/cast-iron-light']['clr-layer-1'].$value,
  );
  expect(sets['roles/cast-iron-light']['clr-field'].$value).toBe(
    sets['roles/cast-iron-light']['clr-field-1'].$value,
  );
  expect(sets['roles/cast-iron-light']).not.toHaveProperty(
    'clr-inverse-scheme',
  );
  expect(sets['roles/cast-iron-light']['clr-texture'].$value).toBe(
    'rgba(0, 159, 228, 0.2)',
  );
  expect(sets['roles/cast-iron-dark']).not.toHaveProperty(
    'cta-background-color',
  );
});

test('exports both variations of a custom subset with the installed default first', () => {
  const subset = {
    ...tokens,
    defaultColorway: 'pilot-light',
    colorways: {
      'sea-salt': tokens.colorways['sea-salt'],
      'pilot-light': { ...tokens.colorways['pilot-light'], label: 'Pilot LED' },
    },
  };
  const edited = resolveBuilderDesignColorway(
    {
      colorways: [
        { name: 'sea-salt', source: 'sea-salt' },
        { name: 'pilot-light', source: 'pilot-light' },
        {
          name: 'night-sky',
          source: 'sea-salt',
          light: { link: '--pal-brand-900' },
        },
      ],
    },
    subset,
  );
  const files = storedFiles(exportFigmaVariables(subset, edited));
  const studio = JSON.parse(exportTokensStudio(subset, edited));
  expect(files['README.md']).toContain('Pilot LED Light');
  expect(studio.$themes.map(({ name }) => name)).toEqual([
    'Pilot LED Light',
    'Pilot LED Dark',
    'Sea Salt Light',
    'Sea Salt Dark',
    'Night Sky Light',
    'Night Sky Dark',
  ]);
  expect(Object.keys(files)).toEqual([
    'README.md',
    'Palette/Default.json',
    ...studio.$themes.map(({ id }) => `Roles/${id}.json`),
  ]);
  expect(studio['roles/sea-salt-light']['clr-link'].$value).toBe(
    '{pal-brand-800}',
  );
  expect(studio['roles/night-sky-light']['clr-link'].$value).toBe(
    '{pal-brand-900}',
  );
  expect(studio['roles/night-sky-dark']['clr-inverse-link'].$value).toBe(
    '{pal-brand-900}',
  );
  expect(
    JSON.parse(files['Roles/night-sky-light.json'])['clr-link'].$extensions[
      'com.figma.aliasData'
    ].targetVariableName,
  ).toBe('pal-brand-900');
  expect(
    JSON.parse(files['Roles/sea-salt-light.json'])['clr-link'].$extensions[
      'com.figma.aliasData'
    ].targetVariableName,
  ).toBe('pal-brand-800');
});

test('an empty install does not export System as an editable colorway', () => {
  const empty = {
    colorways: {},
    colorwayRoleValues: {},
    defaultColorway: '',
    reference: [],
  };
  const resolved = resolveBuilderDesignColorway({}, empty);
  const files = storedFiles(exportFigmaVariables(empty, resolved));
  expect(
    Object.keys(files).filter((path) => path.startsWith('Roles/')),
  ).toEqual([]);
  expect(JSON.parse(exportTokensStudio(empty, resolved)).$themes).toEqual([]);
});
