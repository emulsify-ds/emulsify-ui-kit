/**
 * @file Exports resolved Colorway Builder tokens for Figma Variables and Tokens Studio.
 */

import { parseColor, toHex } from './color.js';
import { colorwayLabel } from './colorway-recipe.js';
import { roleProperties } from './colorway-preview.js';
import { writeStoredZip } from './zip-store.js';

const figmaReadme = `# Import these variables into Figma

1. Extract this archive. Open Variables in an editable Figma Design file.
2. Create a collection named Palette and drag Palette/Default.json into it.
3. Create a collection named Roles, then drag the Roles JSON files into it
   together. Each file creates a mode for one Container Colorway Variation.
   Import Palette before Roles so Figma can link color aliases by name.

The number of modes available depends on your Figma plan. If needed, use
the Roles files for the modes you use, or put a subset in a separate file.
Figma uses the left-most mode as the default.

https://help.figma.com/hc/en-us/articles/15343816063383-Modes-for-variables/
`;

/**
 * Preserve alpha from CSS textures while using the builder's sRGB conversions.
 *
 * @param {string} value - Resolved sRGB or CSS color.
 * @returns {object} DTCG sRGB color including opacity.
 */
function colorValue(value) {
  if (value === 'transparent')
    return {
      colorSpace: 'srgb',
      components: [0, 0, 0],
      alpha: 0,
      hex: '#000000',
    };

  let opacity = 1;
  let opaque = value;
  const hexAlpha = /^(#[\da-f]{3}|#[\da-f]{6})([\da-f]{1,2})$/iu.exec(value);
  if (hexAlpha && [5, 9].includes(value.length)) {
    const [, rgb, alpha] = hexAlpha;
    opacity =
      Number.parseInt(alpha.length === 1 ? alpha.repeat(2) : alpha, 16) / 255;
    opaque = rgb;
  }
  const functionalAlpha =
    /^(.*)\/\s*([\d.]+%?)\s*\)$/u.exec(value) ??
    /^((?:rgba|hsla)\([^,]+,[^,]+,[^,]+),\s*([\d.]+%?)\s*\)$/u.exec(value);
  if (functionalAlpha) {
    const [, channels, alpha] = functionalAlpha;
    opacity = alpha.endsWith('%')
      ? Number.parseFloat(alpha) / 100
      : Number(alpha);
    opaque = channels.trimEnd() + ')';
  }
  const components = parseColor(opaque);
  return {
    colorSpace: 'srgb',
    components,
    alpha: Math.min(1, Math.max(0, opacity)),
    hex: toHex(components),
  };
}

/**
 * Convert a resolved color to the two tools' supported value encodings.
 *
 * @param {string} value - Resolved CSS color.
 * @param {boolean} figma - Whether to use Figma's DTCG color object.
 * @returns {object|string} Exported color.
 */
function designColor(value, figma) {
  const color = colorValue(value);
  if (figma) return color;
  const { alpha, components, hex } = color;
  if (alpha === 1) return hex;
  const channels = [];
  for (const channel of components) channels.push(Math.round(channel * 255));
  return `rgba(${channels.join(', ')}, ${alpha})`;
}

/**
 * Build aliases from the source references. Different steps can resolve to
 * the same color, so looking up a step by its hex value loses information.
 * @param {object} draft - Resolved recipe and its portable source.
 * @param {boolean} figma - Use Figma's object and alias format.
 * @returns {object} Only the palette steps used by the two role modes.
 */
function collectTokens(draft, figma) {
  const { name, label, roles, file } = draft;
  const palette = {};
  const modes = [];
  for (const variation of ['light', 'dark']) {
    const definitions = {};
    const sources = roleProperties(file, variation);
    for (const [property, color] of Object.entries(
      roleProperties(roles, variation),
    )) {
      const source = sources[property];
      const definition = {
        $type: 'color',
        $value: designColor(color, figma),
        $description: source.$description,
      };
      const ref = /^\{(ramps|palette)\.([a-z0-9.-]+)\}$/u.exec(source.$value);
      if (ref) {
        const prefix = ref[1] === 'ramps' ? 'pal-local-' + name + '-' : 'pal-';
        const target = prefix + ref[2].replaceAll('.', '-');
        palette[target] = { $type: 'color', $value: definition.$value };
        if (figma) {
          definition.$extensions = {
            'com.figma.aliasData': {
              targetVariableSetName: 'Palette',
              targetVariableName: target,
            },
          };
        } else {
          definition.$value = '{' + target + '}';
        }
      }
      definitions[property.slice(2)] = definition;
    }
    modes.push({
      id: name + '-' + variation,
      name: label + ' ' + colorwayLabel(variation),
      tokens: definitions,
    });
  }
  return { palette, modes };
}

/**
 * Serialize a design token file with a final newline.
 *
 * @param {object} value - Token file contents.
 * @returns {string} Pretty-printed JSON.
 */
function json(value) {
  return JSON.stringify(value, null, 2) + '\n';
}

/**
 * Export one native Figma Variables import file per collection and mode.
 *
 * @param {object} draft - The recipe for this colorway.
 * @returns {Uint8Array} Store-only ZIP with JSON and an import guide.
 */
export function exportFigmaVariables(draft) {
  const { palette, modes } = collectTokens(draft, true);
  const files = {
    'README.md': figmaReadme,
    'Palette/Default.json': json(palette),
  };
  files['README.md'] +=
    '\nSet ' + modes[0].name + ' as the default Roles mode to match the kit.\n';
  for (const mode of modes) {
    files[`Roles/${mode.id}.json`] = json(mode.tokens);
  }
  return writeStoredZip(files);
}

/**
 * Export one Tokens Studio file with the palette and every role mode.
 *
 * @param {object} draft - The recipe for this colorway.
 * @returns {string} Plugin-compatible JSON in the W3C token format.
 */
export function exportTokensStudio(draft) {
  const { palette, modes } = collectTokens(draft, false);
  const sets = { palette };
  const selections = [];
  for (const mode of modes) {
    const set = `roles/${mode.id}`;
    sets[set] = mode.tokens;
    selections.push({
      id: mode.id,
      name: mode.name,
      group: 'Roles',
      selectedTokenSets: { palette: 'source', [set]: 'enabled' },
    });
  }
  return json({
    ...sets,
    $themes: selections,
    $metadata: { tokenSetOrder: Object.keys(sets) },
  });
}
