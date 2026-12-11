/**
 * @file Exports resolved Theme Builder tokens for Figma Variables and Tokens Studio.
 */

import { parseColor, toHex } from './color.js';
import { writeStoredZip } from './zip-store.js';

const collections = [
  ['Palette', /^--pal-/u],
  ['Type', /^--(?:ff|fs|fw|lh|ls)-/u],
  [
    'Shape and Space',
    /^(?:--(?:r|bw|space|op)-|--focus-offset$|--content-width(?:-|$)|breakpoint\.)/u,
  ],
  ['Motion', /^--mo-/u],
];
const dimensionName =
  /^(?:--(?:fs|ls|r|bw|space)-|--focus-offset$|--content-width(?:-|$)|breakpoint\.)/u;
const size = /^(-?(?:\d+\.?\d*|\.\d+))(px|rem)$/iu;
const easingCurves = {
  linear: [0, 0, 1, 1],
  ease: [0.25, 0.1, 0.25, 1],
  'ease-in': [0.42, 0, 1, 1],
  'ease-out': [0, 0, 0.58, 1],
  'ease-in-out': [0.42, 0, 0.58, 1],
};

const figmaReadme = `# Import these variables into Figma

1. Extract this archive. Open Variables in an editable Figma Design file.
2. Create a collection named Palette and drag Palette/Default.json into it.
3. Create a collection named Roles, then drag the Roles JSON files into it
   together. Each file creates a mode. The file names identify the modes.
   Import Palette before Roles so Figma can link color aliases by name.
4. Make one collection each for Type, Shape and Space, and Motion. Import
   the Default.json in each matching folder.

The number of modes available depends on your Figma plan. If needed, use
the Roles files for the modes you use, or put a subset in a separate file.
Figma uses the left-most mode as the default.

Font tokens use the first family from the CSS stack. Rem measurements use
a 16px root size. Relative measurements that need a layout context and
CSS easing curves are imported as strings. Motion durations use seconds.

https://help.figma.com/hc/en-us/articles/15343816063383-Modes-for-variables/
`;

/**
 * Keep token prefixes visible to make imported names easy to match to CSS.
 *
 * @param {string} name - CSS custom property or breakpoint name.
 * @returns {string} Design token name.
 */
function designName(name) {
  return name.replace(/^--/u, '').replace(/^breakpoint\./u, 'breakpoint-');
}

/**
 * Label a mode using its portable theme slug or variation.
 *
 * @param {string} name - Hyphen-delimited name.
 * @returns {string} Display title.
 */
function title(name) {
  const words = [];
  for (const word of name.split('-')) {
    words.push(word.charAt(0).toUpperCase() + word.slice(1));
  }
  return words.join(' ');
}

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
 * Store a token with a valid importer type and its reference description.
 *
 * @param {string} type - Design token type.
 * @param {*} value - Value compatible with the selected importer.
 * @param {string} description - Token reference description.
 * @returns {object} DTCG-style token.
 */
function designToken(type, value, description) {
  return { $type: type, $value: value, $description: description };
}

/**
 * Translate a foundation token into the target tool's native value type.
 *
 * @param {string} name - Kit token name.
 * @param {string|number} value - Effective CSS value.
 * @param {string} description - Token reference description.
 * @param {boolean} figma - Whether to use Figma's native Variables import.
 * @returns {object} Design token.
 */
function foundationToken(name, value, description, figma) {
  const css = String(value);
  if (name.startsWith('--pal-'))
    return designToken('color', designColor(css, figma), description);
  if (name.startsWith('--ff-')) {
    const firstFamily = css
      .split(',')[0]
      .trim()
      .replace(/^['"]|['"]$/gu, '');
    return designToken('fontFamily', firstFamily, description);
  }
  if (name.startsWith('--fw-'))
    return designToken(
      figma ? 'number' : 'fontWeight',
      Number(css),
      description,
    );
  if (name === '--mo-duration') {
    const seconds = Number.parseFloat(css) / (css.endsWith('ms') ? 1000 : 1);
    return designToken('duration', { value: seconds, unit: 's' }, description);
  }
  if (name.startsWith('--mo-easing') && !figma) {
    const bezier = /^cubic-bezier\((.+)\)$/u
      .exec(css)?.[1]
      .split(',')
      .map(Number);
    const curve = easingCurves[css] ?? bezier;
    if (curve) return designToken('cubicBezier', curve, description);
  }
  if (dimensionName.test(name)) {
    const match = size.exec(css);
    if (match || css === '0') {
      const [, amount = '0', unit = 'px'] = match ?? [];
      const length = figma
        ? {
            value: Number(amount) * (unit.toLowerCase() === 'rem' ? 16 : 1),
            unit: 'px',
          }
        : `${amount}${unit.toLowerCase()}`;
      return designToken('dimension', length, description);
    }
  } else if (css && Number.isFinite(Number(css))) {
    return designToken('number', Number(css), description);
  }
  return designToken(figma ? 'string' : 'other', css, description);
}

/**
 * Collect each foundation set and each independently resolved role mode.
 *
 * @param {object} tokens - Kit reference metadata and default theme.
 * @param {object} resolved - Effective root values, modes and palette aliases.
 * @param {object} resolved.root - Effective values keyed by custom property.
 * @param {object} resolved.themes - Effective values keyed by theme and variation.
 * @param {object} resolved.paletteAliases - Role-to-palette references keyed by theme and variation.
 * @param {string} [resolved.defaultTheme] - Active default theme in an edited roster.
 * @param {boolean} figma - Whether to use Figma's value and alias dialect.
 * @returns {object} Common token sets and named role modes.
 */
function collectTokens(tokens, resolved, figma) {
  const {
    root,
    themes,
    paletteAliases,
    defaultTheme = tokens.defaultTheme,
  } = resolved;
  const foundations = {};
  const roles = [];
  const hooks = [];
  for (const { name, tier, value, description } of tokens.reference) {
    if (name.startsWith('--clr-')) {
      roles.push({ name, description });
      continue;
    }
    let group;
    for (const [collection, pattern] of collections) {
      if (pattern.test(name)) {
        group = collection;
        break;
      }
    }
    const key = designName(name);
    if (group) {
      (foundations[group] ??= {})[key] = foundationToken(
        name,
        root[name] ?? value,
        description,
        figma,
      );
    } else if (!figma && tier === 'hook') {
      hooks.push({ name, description });
      if (Object.hasOwn(root, name)) {
        (foundations.Hooks ??= {})[key] = designToken(
          'other',
          root[name],
          description,
        );
      }
    }
  }

  const themeNames = Object.keys(themes);
  if (themeNames.includes(defaultTheme)) {
    themeNames.splice(themeNames.indexOf(defaultTheme), 1);
    themeNames.unshift(defaultTheme);
  }
  const modes = [];
  for (const theme of themeNames) {
    for (const variation of ['light', 'dark']) {
      const values = themes[theme][variation];
      const definitions = {};
      for (const { name, description } of roles) {
        const value = values[name];
        if (name.endsWith('-scheme')) {
          definitions[designName(name)] = designToken(
            figma ? 'string' : 'text',
            value,
            description,
          );
          continue;
        }
        const alias = paletteAliases?.[theme]?.[variation]?.[name];
        const target = alias ? designName(alias) : undefined;
        const variable = designToken(
          'color',
          target && !figma ? `{${target}}` : designColor(value, figma),
          description,
        );
        if (target && figma) {
          variable.$extensions = {
            'com.figma.aliasData': {
              targetVariableSetName: 'Palette',
              targetVariableName: target,
            },
          };
        }
        definitions[designName(name)] = variable;
      }
      for (const { name, description } of hooks) {
        if (Object.hasOwn(values, name) && values[name] !== root[name]) {
          definitions[designName(name)] = designToken(
            'other',
            values[name],
            description,
          );
        }
      }
      modes.push({
        id: `${theme}-${variation}`,
        name: `${title(theme)} ${title(variation)}`,
        tokens: definitions,
      });
    }
  }
  return { foundations, modes };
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
 * @param {object} tokens - Generated kit token reference.
 * @param {object} resolved - Effective root values, modes and palette aliases.
 * @returns {Uint8Array} Store-only ZIP with JSON and an import guide.
 */
export function exportFigmaVariables(tokens, resolved) {
  const { foundations, modes } = collectTokens(tokens, resolved, true);
  const files = { 'README.md': figmaReadme };
  if (modes.length) {
    files['README.md'] +=
      `\nSet ${modes[0].name} as the default Roles mode to match the kit.\n`;
  }
  for (const [collection, variables] of Object.entries(foundations)) {
    files[`${collection}/Default.json`] = json(variables);
  }
  for (const mode of modes) {
    files[`Roles/${mode.id}.json`] = json(mode.tokens);
  }
  return writeStoredZip(files);
}

/**
 * Export one Tokens Studio file with common token sets and every role mode.
 *
 * @param {object} tokens - Generated kit token reference.
 * @param {object} resolved - Effective root values, modes and palette aliases.
 * @returns {string} Plugin-compatible JSON in the W3C token format.
 */
export function exportTokensStudio(tokens, resolved) {
  const { foundations, modes } = collectTokens(tokens, resolved, false);
  const sets = {};
  const commonSets = {};
  for (const [collection, definitions] of Object.entries(foundations)) {
    const key = collection.toLowerCase().replaceAll(' ', '-');
    sets[key] = definitions;
    commonSets[key] = collection === 'Palette' ? 'source' : 'enabled';
  }
  const themes = [];
  for (const mode of modes) {
    const set = `roles/${mode.id}`;
    sets[set] = mode.tokens;
    themes.push({
      id: mode.id,
      name: mode.name,
      group: 'Roles',
      selectedTokenSets: { ...commonSets, [set]: 'enabled' },
    });
  }
  return json({
    ...sets,
    $themes: themes,
    $metadata: { tokenSetOrder: Object.keys(sets) },
  });
}
