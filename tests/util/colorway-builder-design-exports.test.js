/**
 * @file Checks Figma and Tokens Studio exports from an edited colorway.
 * @jest-environment node
 */

import {
  createColorway,
  defaultSeeds,
} from '../../src/util/colorway-recipe.js';
import {
  exportFigmaVariables,
  exportTokensStudio,
} from '../../src/util/colorway-builder-design-exports.js';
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

const draft = createColorway({
  name: 'night-sky',
  seeds: { ...defaultSeeds, primary: '#265d2d' },
  overrides: { light: { link: '850' } },
});

test('Figma exports one palette and just this draft’s two modes', () => {
  const files = storedFiles(exportFigmaVariables(draft));
  expect(Object.keys(files)).toEqual([
    'README.md',
    'Palette/Default.json',
    'Roles/night-sky-light.json',
    'Roles/night-sky-dark.json',
  ]);
  expect(files['README.md']).toContain('Import Palette before Roles');
  expect(files['README.md']).toContain('Night Sky Light');
  const palette = JSON.parse(files['Palette/Default.json']);
  const light = JSON.parse(files['Roles/night-sky-light.json']);
  const dark = JSON.parse(files['Roles/night-sky-dark.json']);
  expect(Object.keys(light)).toEqual(Object.keys(dark));
  expect(light['clr-link']).toMatchObject({
    $type: 'color',
    $value: { colorSpace: 'srgb', hex: draft.roles.light.link, alpha: 1 },
    $extensions: {
      'com.figma.aliasData': {
        targetVariableSetName: 'Palette',
        targetVariableName: 'pal-local-night-sky-primary-850',
      },
    },
  });
  for (const mode of [light, dark]) {
    for (const token of Object.values(mode)) {
      expect(token.$type).toEqual('color');
      const alias = token.$extensions?.['com.figma.aliasData'];
      if (alias)
        expect(token.$value).toEqual(palette[alias.targetVariableName].$value);
    }
    expect(mode['clr-layer']).toEqual(mode['clr-layer-1']);
    expect(mode['clr-field']).toEqual(mode['clr-field-1']);
    expect(mode).not.toHaveProperty('clr-scheme');
    expect(mode).not.toHaveProperty('clr-inverse-scheme');
  }
  expect(light['clr-inverse-link']).toEqual(dark['clr-link']);
  expect(light['clr-texture'].$value.alpha).toEqual(0.2);
  expect(dark['clr-texture'].$value.alpha).toEqual(0.12);
  expect(light['clr-texture']).not.toHaveProperty('$extensions');
});

test('Tokens Studio resolves references and opacity with no unrelated palettes or modes', () => {
  const { $themes, $metadata, ...sets } = JSON.parse(exportTokensStudio(draft));
  expect($metadata.tokenSetOrder).toEqual(Object.keys(sets));
  expect($themes.map(({ name }) => name)).toEqual([
    'Night Sky Light',
    'Night Sky Dark',
  ]);
  expect(Object.keys(sets)).toEqual([
    'palette',
    'roles/night-sky-light',
    'roles/night-sky-dark',
  ]);
  const used = new Set();
  for (const mode of $themes) {
    const key = 'roles/' + mode.id;
    expect(mode.selectedTokenSets).toEqual({
      palette: 'source',
      [key]: 'enabled',
    });
    const roles = sets[key];
    expect(roles['clr-texture'].$value).toMatch(
      /^rgba\(\d+, \d+, \d+, 0\.(2|12)\)$/u,
    );
    expect(roles['clr-layer'].$value).toEqual(roles['clr-layer-1'].$value);
    expect(roles['clr-field'].$value).toEqual(roles['clr-field-1'].$value);
    for (const { $type, $value } of Object.values(roles)) {
      expect($type).toEqual('color');
      if ($value.startsWith('{')) used.add($value.slice(1, -1));
    }
  }
  expect(new Set(Object.keys(sets.palette))).toEqual(used);
  expect(sets['roles/night-sky-light']['clr-link'].$value).toBe(
    '{pal-local-night-sky-primary-850}',
  );
  expect(sets['roles/night-sky-dark']['clr-inverse-link'].$value).toBe(
    '{pal-local-night-sky-primary-850}',
  );
  expect(sets['roles/night-sky-dark']['clr-error'].$value).toBe(
    '{pal-error-dark}',
  );
  expect(sets.palette['pal-local-night-sky-primary-850'].$value).toBe(
    draft.roles.light.link,
  );
});
