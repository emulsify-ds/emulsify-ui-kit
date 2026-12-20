/**
 * @file Exports a skin's DTCG overrides and Figma variables from the settings editor.
 */

import { shadowCss, shadowLayers } from './skin-token-values.js';
import { writeStoredZip } from './zip-store.js';

/**
 * Serializes a token document for download.
 * @param {object} document - Token definitions.
 * @returns {string} Indented JSON with a final newline.
 */
function json(document) {
  return `${JSON.stringify(document, null, 2)}\n`;
}

/**
 * Writes edits that can be installed in the selected skin's tokens directory.
 * @param {object} overrides - Edited CSS custom properties.
 * @param {Array} reference - Editable skin token reference entries.
 * @returns {string} DTCG token file.
 */
export function exportSkinTokens(overrides, reference) {
  const result = {};
  for (const { name, path, type, description } of reference) {
    if (!Object.hasOwn(overrides, name)) continue;
    let group = result;
    for (const segment of path.slice(0, -1)) group = group[segment] ??= {};
    group[path.at(-1)] = {
      $type: type,
      $value:
        type === 'shadow' ? shadowLayers(overrides[name]) : overrides[name],
      $description: description,
    };
  }
  return json(result);
}

/**
 * Maps a skin's DTCG overrides back to their CSS custom properties.
 * @param {string} source - DTCG token file contents.
 * @param {Array} reference - Editable skin token reference entries.
 * @returns {object} Skin token overrides keyed by CSS name.
 */
export function importSkinTokens(source, reference) {
  const contract = new Map();
  const groups = new Set();
  for (const token of reference) {
    contract.set(token.path.join('.'), token);
    groups.add(token.path.slice(0, -1).join('.'));
  }
  const overrides = {};

  /**
   * Visits authored groups without modifying the source data.
   * @param {object} group - Current DTCG group.
   * @param {string} path - Dot-separated group path.
   */
  function readGroup(group, path) {
    if (!group || typeof group !== 'object' || Array.isArray(group)) {
      throw new Error(`Expected a DTCG token group at ${path || 'the root'}.`);
    }
    for (const [name, value] of Object.entries(group)) {
      if (['$description', '$extensions'].includes(name)) continue;
      const key = path ? `${path}.${name}` : name;
      const token = contract.get(key);
      if (token) {
        const literal =
          token.type === 'shadow' ? shadowCss(value?.$value) : value?.$value;
        if (
          value?.$type !== token.type ||
          !['string', 'number'].includes(typeof literal)
        ) {
          throw new Error(`Use a ${token.type} value for ${key}.`);
        }
        overrides[token.name] = String(literal);
      } else if (groups.has(key)) {
        readGroup(value, key);
      } else {
        throw new Error(`Unknown skin token ${key}.`);
      }
    }
  }

  readGroup(JSON.parse(source), '');
  return overrides;
}

/**
 * Converts a CSS value to a Figma variable import value and type.
 * @param {string} value - Resolved CSS custom property.
 * @param {string} type - Token's declared type.
 * @returns {Array} Figma type and value.
 */
function figmaValue(value, type) {
  if (type === 'fontFamily') {
    return [
      type,
      value
        .split(',')[0]
        .trim()
        .replace(/^['"]|['"]$/gu, ''),
    ];
  }
  if (type === 'duration') {
    return [
      type,
      {
        value: Number.parseFloat(value) / (value.endsWith('ms') ? 1000 : 1),
        unit: 's',
      },
    ];
  }
  if (type === 'number' || type === 'fontWeight')
    return ['number', Number(value)];
  const length = /^(-?(?:\d+(?:\.\d*)?|\.\d+))(px|rem)$/u.exec(value);
  if (length || (type === 'dimension' && value === '0')) {
    return [
      'dimension',
      {
        value: length ? Number(length[1]) * (length[2] === 'rem' ? 16 : 1) : 0,
        unit: 'px',
      },
    ];
  }
  return ['string', value];
}

/**
 * Packages the edited skin and density values as three Figma collections.
 * @param {object} values - Effective token values keyed by CSS name.
 * @param {Array} reference - Skin and density token reference entries.
 * @returns {Uint8Array} Store-only ZIP containing the collection files.
 */
export function exportSkinFigma(values, reference) {
  const collections = { Type: {}, 'Shape and Space': {}, Motion: {} };
  for (const { name, description, type = 'dimension' } of reference) {
    if (!Object.hasOwn(values, name)) continue;
    const collection = name.startsWith('--mo-')
      ? 'Motion'
      : /^--(?:ff|fs|fw|lh|ls)-/u.test(name)
        ? 'Type'
        : 'Shape and Space';
    const value = values[name];
    const alias = /^var\((--space-\d+)\)$/u.exec(value)?.[1];
    const [$type, $value] = figmaValue(values[alias] ?? value, type);
    collections[collection][name.slice(2)] = {
      $type,
      $value,
      $description: description,
    };
  }
  const files = {
    'README.md':
      '# Import skin settings into Figma\n\nCreate a collection for Type, Shape and Space, and Motion. Drag the matching JSON file into each collection as a mode. Dimensions in rem use a 16 px base. Relative values Figma cannot convert directly are represented as strings.\n\nhttps://help.figma.com/hc/en-us/articles/15343816063383-Modes-for-variables/\n',
  };
  for (const [name, collection] of Object.entries(collections)) {
    files[`${name}/Default.json`] = json(collection);
  }
  return writeStoredZip(files);
}
