/**
 * @file Verifies Skin Builder token round-trips and native Figma exports.
 * @jest-environment node
 */

import {
  exportSkinFigma,
  exportSkinTokens,
  importSkinTokens,
} from '../../src/util/skin-builder-design-exports.js';

const reference = [
  {
    name: '--ff-heading',
    path: ['font-family', 'heading'],
    type: 'fontFamily',
    description: 'Heading family.',
  },
  {
    name: '--r-md',
    path: ['radius', 'md'],
    type: 'dimension',
    description: 'Medium radius.',
  },
  {
    name: '--mo-duration',
    path: ['motion', 'duration'],
    type: 'duration',
    description: 'Motion duration.',
  },
  {
    name: '--el-floating',
    path: ['elevation', 'floating'],
    type: 'shadow',
    description: 'Menu shadow.',
  },
];
const overrides = {
  '--ff-heading': '"Source Serif 4", Georgia, serif',
  '--r-md': '0.75rem',
  '--mo-duration': '250ms',
  '--el-floating':
    '0 2px 4px 0 #0002, 0 10px 24px -12px light-dark(rgb(0 0 0 / 34%), rgb(0 0 0 / 60%))',
};

test('round-trips DTCG package tokens and leaves settings-only declarations out', () => {
  const source = exportSkinTokens(
    { ...overrides, '--space-4': '0.5rem', '--cta-color': 'var(--clr-link)' },
    reference,
  );
  expect(importSkinTokens(source, reference)).toEqual(overrides);
  const { elevation } = JSON.parse(source);
  expect(elevation.floating.$value).toHaveLength(2);
  expect(elevation.floating.$value[1].spread).toBe('-12px');
  expect(source).not.toMatch(/--space|--cta/);
  expect(() =>
    importSkinTokens(
      '{"radius":{"small":{"$type":"dimension","$value":"0"}}}',
      reference,
    ),
  ).toThrow('Unknown skin token radius.small');
  expect(() =>
    importSkinTokens(
      '{"radius":{"md":{"$type":"color","$value":"red"}}}',
      reference,
    ),
  ).toThrow('Use a dimension value for radius.md');
});

/**
 * Reads the ZIP's stored local entries without a compression dependency.
 * @param {Uint8Array} bytes - Stored ZIP export.
 * @returns {Map} File names and decoded text.
 */
function storedFiles(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder();
  const files = new Map();
  let offset = 0;
  while (view.getUint32(offset, true) === 0x04034b50) {
    const length = view.getUint32(offset + 18, true);
    const filenameLength = view.getUint16(offset + 26, true);
    const extraLength = view.getUint16(offset + 28, true);
    const filenameStart = offset + 30;
    const contentStart = filenameStart + filenameLength + extraLength;
    files.set(
      decoder.decode(
        bytes.subarray(filenameStart, filenameStart + filenameLength),
      ),
      decoder.decode(bytes.subarray(contentStart, contentStart + length)),
    );
    offset = contentStart + length;
  }
  return files;
}

test('writes the three Figma collections with a single family, px, and seconds', () => {
  const files = storedFiles(
    exportSkinFigma(
      {
        ...overrides,
        '--space-4': '0.25rem',
        '--space-section': 'var(--space-4)',
      },
      [
        ...reference,
        { name: '--space-section', description: 'Section rhythm.' },
      ],
    ),
  );
  expect(JSON.parse(files.get('Type/Default.json'))['ff-heading'].$value).toBe(
    'Source Serif 4',
  );
  expect(
    JSON.parse(files.get('Shape and Space/Default.json'))['r-md'].$value,
  ).toEqual({ value: 12, unit: 'px' });
  expect(
    JSON.parse(files.get('Shape and Space/Default.json'))['space-section']
      .$value,
  ).toEqual({ value: 4, unit: 'px' });
  expect(
    JSON.parse(files.get('Motion/Default.json'))['mo-duration'].$value,
  ).toEqual({ value: 0.25, unit: 's' });
});
