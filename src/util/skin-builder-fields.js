/**
 * @file Translates the editor's human units to the installed token contract.
 */

import tokens from '../base/tokens/tokens.json' with { type: 'json' };
import components from '../components/components.json' with { type: 'json' };
import { allowedProperties } from './skin-settings-file.js';

export const context = { tokens, components };
const entries = [...components.components, ...(components.layouts ?? [])];
const labels = new Map();
for (const entry of entries) labels.set(entry.name, entry.title);
const reference = new Map();
for (const token of tokens.reference) reference.set(token.name, token);
const types = allowedProperties(context);

/**
 * Keep scaled groups in step with their token families.
 * @param {RegExp} pattern - Names belonging to one scale.
 * @returns {string[]} Matching CSS custom properties.
 */
function matching(pattern) {
  const names = [];
  for (const name of reference.keys()) {
    if (pattern.test(name)) names.push(name);
  }
  return names;
}
const raised = matching(/^--el-(raised|lifted|floating|modal)$/u);

/**
 * Classic cards use their own shadows until the author changes elevation.
 * Link their existing hooks to the edited roles only when Teaser is installed.
 * @param {string} skin - Starting skin.
 * @param {object} values - Edited tokens.
 * @returns {object} Defaults that explicit component overrides can replace.
 */
export function cardSettings(skin, values) {
  const settings = {};
  if (skin === 'classic') {
    for (const [hook, role] of [
      ['--teaser-box-shadow', '--el-raised'],
      ['--teaser-box-shadow-hover', '--el-lifted'],
    ]) {
      if (types.has(hook) && values[role]) settings[hook] = 'var(' + role + ')';
    }
  }
  return settings;
}

// A Classic-only install omits Air's package. Keep its four shadow recipes
// available for the strength slider, with a test against the source values.
export const shadowDefaults = {
  '--el-raised':
    '0 1px 2px 0 light-dark(rgb(0 0 0 / 8%), rgb(0 0 0 / 30%)), 0 10px 24px -12px light-dark(rgb(0 0 0 / 34%), rgb(0 0 0 / 60%))',
  '--el-lifted':
    '0 2px 4px 0 light-dark(rgb(0 0 0 / 8%), rgb(0 0 0 / 30%)), 0 16px 32px -14px light-dark(rgb(0 0 0 / 36%), rgb(0 0 0 / 64%))',
  '--el-floating':
    '0 4px 10px 0 light-dark(rgb(0 0 0 / 10%), rgb(0 0 0 / 34%)), 0 22px 44px -18px light-dark(rgb(0 0 0 / 38%), rgb(0 0 0 / 68%))',
  '--el-modal':
    '0 8px 20px 0 light-dark(rgb(0 0 0 / 12%), rgb(0 0 0 / 38%)), 0 36px 72px -24px light-dark(rgb(0 0 0 / 44%), rgb(0 0 0 / 74%))',
};

const scaleGroups = {
  '--fs-body': matching(
    /^--fs-(tiny|x-small|caption|small|body|lead|label|subhead|legend|required|hero-text-max)$/u,
  ),
  '--fs-h1': matching(
    /^--fs-(h[1-5]|h[1-4]-min|display|hero|hero-min|uber|colossus)$/u,
  ),
  '--lh-h1': matching(/^--lh-((heading-)?h[1-5]|display|hero|uber|colossus)$/u),
  '--space-16': matching(/^--space-\d+$/u),
  '--mo-distance-md': matching(/^--mo-distance-/u),
  '--ff-primary': ['--ff-primary', '--ff-body'],
  '--el-raised': raised,
};

const groups = [
  [
    'type',
    'Type',
    [
      ['--ff-heading', 'Heading Font', 'Titles and headings'],
      ['--ff-primary', 'Text Font', 'Body copy and controls'],
      ['--ff-secondary', 'Accent Font', 'Quotes and accents'],
      ['--fs-body', 'Text Size', 'Body and smaller text', 12, 28],
      ['--fs-h1', 'Heading Size', 'The full heading scale', 24, 96],
      [
        '--fw-primary-bold',
        'Bold Weight',
        'Emphasis and bold labels',
        100,
        900,
        10,
      ],
      ['--lh-h1', 'Heading Line Height', 'Space between title lines', 90, 200],
    ],
  ],
  [
    'corners',
    'Corners and Borders',
    [
      ['--r-sm', 'Small Corners', 'Compact shapes', 0, 24],
      ['--r-md', 'Medium Corners', 'Controls and tiles', 0, 32],
      ['--r-lg', 'Large Corners', 'Panels and cards', 0, 48],
      ['--r-xl', 'Extra Large Corners', 'Large surfaces', 0, 64],
      ['--bw-sm', 'Thin Borders', 'Hairlines and dividers', 0, 4, 0.5],
      ['--bw-md', 'Medium Borders', 'Control outlines', 0, 8, 0.5],
      ['--bw-lg', 'Thick Borders', 'Strong accents', 0, 12, 0.5],
    ],
  ],
  [
    'spacing',
    'Spacing',
    [
      ['--space-16', 'Base Gap', 'The entire spacing scale', 4, 40],
      [
        '--space-section',
        'Section Spacing',
        'Room above and below sections',
        0,
        128,
        4,
      ],
      [
        '--content-width',
        'Content Width',
        'The standard reading width',
        320,
        1600,
        16,
      ],
    ],
  ],
  [
    'depth',
    'Depth',
    [
      ['--el-raised', 'Shadows', 'Depth from cards to dialogs', 0, 200],
      ['--glass-blur', 'Glass Blur', 'Softens what shows through glass', 0, 40],
      [
        '--glass-opacity',
        'Glass Tint',
        'Controls how solid glass looks',
        0,
        100,
      ],
      [
        '--glass-saturation',
        'Glass Color',
        'Intensifies color behind glass',
        0,
        300,
      ],
    ],
  ],
  [
    'motion',
    'Motion',
    [
      [
        '--mo-duration-feedback',
        'Hover and Focus',
        'Control feedback',
        0,
        500,
        10,
      ],
      [
        '--mo-duration-spatial',
        'Movement',
        'Sliding between positions',
        0,
        800,
        10,
      ],
      [
        '--mo-duration-structural',
        'Panels and Menus',
        'Opening and closing',
        0,
        1000,
        10,
      ],
      ['--mo-duration-entrance', 'Entrances', 'First appearances', 0, 1600, 10],
      [
        '--mo-distance-md',
        'Slide Distance',
        'Short, medium and long slides',
        0,
        40,
      ],
    ],
  ],
];

const primary = new Map();
for (const [, , fields] of groups) {
  for (const [name, label] of fields) primary.set(name, label);
}

/**
 * Round the result of a unit conversion without dropping fractional pixels.
 * @param {number} number - Converted value.
 * @returns {number} Value for display or export.
 */
function round(number) {
  return Number(number.toFixed(6));
}

/**
 * Give a token or hook a readable name for the advanced controls.
 * @param {string} name - Slug or custom property.
 * @returns {string} Label or group name.
 */
function title(name) {
  const words = [];
  for (const word of name.replace(/^--/u, '').split('-')) {
    words.push(word.charAt(0).toUpperCase() + word.slice(1));
  }
  return words.join(' ');
}

/**
 * Resolve a parent value without flattening the skin's contextual glass defaults.
 * @param {string} name - CSS custom property.
 * @param {string} skin - Starting skin.
 * @param {string} [variation] - Light or dark toolbar choice.
 * @returns {string} CSS value, or an empty string for a component default.
 */
export function initial(name, skin, variation) {
  const token = reference.get(name);
  if (token?.tier === 'skin') return String(token.value[skin] ?? '');
  if (/^--(?:space-|content-width)/u.test(name)) return token?.value ?? '';
  for (const hook of tokens.skins[skin]?.hooks ?? []) {
    if (hook.name !== name) continue;
    const value = Array.isArray(hook.default)
      ? hook.default[Number(variation === 'dark' && name !== '--glass-blur')]
      : hook.default;
    return value?.split(' ')[0] ?? '';
  }
  return '';
}

// These aliases stay live in the compiled CSS, unlike references that the
// token build resolves to a literal. Classic uses the motion mixin fallbacks.
const aliases = {
  air: {
    '--ff-body-role': '--ff-body',
    '--mo-duration': '--mo-duration-structural',
  },
  classic: {
    '--ff-body-role': '--ff-secondary',
    '--mo-easing-settle': '--mo-easing',
    '--mo-distance-sm': '--space-4',
    '--mo-distance-md': '--space-8',
    '--mo-distance-lg': '--space-16',
  },
};

/**
 * Find an override that the property would inherit after a reset.
 * @param {string} name - CSS custom property.
 * @param {string} skin - Starting skin.
 * @param {object} values - Current overrides.
 * @returns {string|undefined} Edited dependency, if any.
 */
function inherited(name, skin, values) {
  if (name === '--space-section') return values['--space-32'];
  if (skin === 'classic' && name.startsWith('--mo-duration-'))
    return values['--mo-duration'];
  return values[aliases[skin]?.[name]];
}

/**
 * Read simple length, time and weight fallbacks from the installed hook index.
 * For responsive padding a slider sets one value on all sides. Its starting
 * value represents the first side. Reset always removes the entire override.
 * @param {object} token - Public component hook and its indexed defaults.
 * @param {string} skin - Starting skin.
 * @param {object} [values] - Current overrides on the hook's dependencies.
 * @returns {string} A CSS scalar or no fixed default.
 */
function hookDefault(token, skin, values = {}) {
  /**
   * Resolve a variable against the live draft before the starting skin.
   * @param {string} name - CSS custom property.
   * @returns {string} CSS value.
   */
  function read(name) {
    return values[name] ?? inherited(name, skin, values) ?? initial(name, skin);
  }
  const hints = [token?.value].flat();
  if (hints.includes('var(--text-with-media-panel-size)'))
    return values['--text-with-media-padding-spotlight'] ?? read('--space-32');
  const corners = ['--r-sm', '--r-md', '--r-lg', '--r-xl'];
  if (skin === 'air') corners.reverse();
  if (skin === 'classic' && hints.includes('50%')) return '50%';
  if (skin === 'classic' && hints.includes('0')) return '0';
  for (const corner of corners) {
    if (hints.includes('var(' + corner + ')')) return read(corner);
  }
  for (const hint of hints) {
    if (typeof hint !== 'string') continue;
    const local = hint.match(/^var\(--local-[\w-]+,\s*([^()]+)\)$/u);
    const value = local?.[1] ?? hint;
    const space = value.match(/^#\{space\((\d+)\)\}(?:\s|$)/u);
    if (space) return read('--space-' + space[1]);
    const weight = value.match(/^#\{font-weight\('([\w-]+)'\)\}$/u);
    if (weight) return read('--fw-' + weight[1]);
    const variable = value.match(/^var\((--(?:space|fs|bw|mo)-[\w-]+)[,)]/u);
    if (variable) return read(variable[1]);
    if (/^-?\d+(\.\d+)?(?:px|rem|em|%|ms|s)?$/u.test(value)) return value;
    if (/padding/u.test(token.name)) {
      const start = value.match(/^(\d+(?:\.\d+)?(?:rem|px)?)\s/u);
      if (start) return start[1];
    }
  }
  return '';
}

/**
 * Read the original shadow recipe even in a Classic-only installation.
 * @param {string} name - Raised elevation role.
 * @returns {string} The 100% shadow.
 */
function airShadow(name) {
  return reference.get(name).value.air ?? shadowDefaults[name];
}

/**
 * Scale all layers in both variations while keeping each alpha in range.
 * @param {string} name - Raised elevation role.
 * @param {number} value - Strength as a percentage.
 * @returns {string} CSS shadow list.
 */
function shadow(name, value) {
  if (value === 0) return 'none';
  return airShadow(name).replace(
    /([\d.]+)%/gu,
    /**
     * Scale this color's alpha.
     * @param {string} match - Percentage in a shadow color.
     * @param {string} alpha - Numeric part.
     * @returns {string} Scaled and capped alpha.
     */
    (match, alpha) => Math.min(100, round((alpha * value) / 100)) + '%',
  );
}

/**
 * Read only complete scalars. A compound shadow starting with 0 is not 0px.
 * @param {string} name - CSS custom property.
 * @param {string} value - CSS from the starting skin or a draft.
 * @param {string} skin - Parent for font-relative units.
 * @param {object} [values] - Current type scale for em values.
 * @returns {number} Display value, or NaN for freeform CSS.
 */
function display(name, value, skin, values = {}) {
  if (raised.includes(name)) {
    if (value === 'none') return 0;
    const firstAlpha = /\/ ([\d.]+)%/u;
    return round(
      (value.match(firstAlpha)?.[1] / airShadow(name).match(firstAlpha)?.[1]) *
        100,
    );
  }
  const match = /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))(px|rem|em|%|ms|s)?$/u.exec(
    value,
  );
  if (!match) return Number.NaN;
  const number = Number(match[1]);
  if (/^--(?:op|lh)-/u.test(name)) return round(number * 100);
  if (match[2] === 's') return round(number * 1000);
  if (match[2] === 'rem') return round(number * 16);
  if (match[2] === 'em') {
    const size = name.replace(/^--ls-/u, '--fs-');
    const parent = size !== name && (values[size] ?? initial(size, skin));
    return round(number * (parent ? display(size, parent, skin) : 16));
  }
  return number;
}

/**
 * Use the same unit on the field, slider and reset button.
 * @param {string} name - CSS custom property.
 * @param {string} value - Starting CSS literal.
 * @returns {string} Human unit, empty for weights and stacking indices.
 */
function unitFor(name, value) {
  if (types.get(name) === 'duration' || /\d(?:ms|s)$/u.test(value)) return 'ms';
  if (
    raised.includes(name) ||
    /^--(?:op|lh)-/u.test(name) ||
    value.endsWith('%')
  )
    return '%';
  if (
    types.get(name) === 'fontWeight' ||
    /(?:z-index|font-weight-current)$/u.test(name)
  )
    return '';
  return 'px';
}

/**
 * Convert a user value back to the unit used in portable CSS.
 * @param {string} name - CSS custom property.
 * @param {number} number - User value.
 * @param {string} unit - Editor unit.
 * @returns {string} CSS literal.
 */
function literal(name, number, unit) {
  if (unit === 'ms') return number + 'ms';
  if (unit === '%')
    return /^--(?:lh|op)-/u.test(name)
      ? String(round(number / 100))
      : number + '%';
  if (unit === '') return String(number);
  return /^--(bw-|glass-|mo-distance-)/u.test(name)
    ? number + 'px'
    : round(number / 16) + 'rem';
}

/**
 * A hook's reset target follows other draft edits. An imported or retained
 * override may have a different unit, e.g. Air's pixels over Classic's 50%.
 * @param {object} field - Field definition.
 * @param {object} values - Edited CSS values.
 * @param {string} skin - Parent skin.
 * @returns {object} Inherited value and units for the control and its reset.
 */
export function fieldDefaults(field, values, skin) {
  const { name, numeric } = field;
  const token = reference.get(name);
  let fallback = inherited(name, skin, values);
  if (numeric && token?.tier === 'hook')
    fallback = hookDefault(token, skin, values);
  if (name.startsWith('--ls-')) fallback = initial(name, skin);
  let start = field.start;
  let resetUnit = field.unit;
  if (fallback) {
    if (!numeric) start = fallback;
    else {
      const number = display(name, fallback, skin, values);
      if (Number.isFinite(number)) {
        start = number;
        resetUnit = unitFor(name, fallback);
      }
    }
  }
  const unit =
    numeric && values[name] ? unitFor(name, values[name]) : resetUnit;
  return { start, unit, resetUnit };
}

/**
 * Get a field's current value in editor units.
 * @param {object} field - Field definition.
 * @param {object} values - Edited CSS values.
 * @param {string} skin - Parent skin.
 * @returns {number|string} Display value or an empty field for custom CSS.
 */
export function fieldValue(field, values, skin) {
  const css = values[field.name];
  if (css === undefined) return fieldDefaults(field, values, skin).start;
  if (!field.numeric) return css;
  const number = display(field.name, css, skin, values);
  return Number.isFinite(number) ? number : '';
}

/**
 * Edit one field, replacing all linked scale steps together.
 * @param {object} field - Edited field.
 * @param {number|string} value - New control value, or empty to reset.
 * @param {string} skin - Parent used for proportional changes.
 * @param {object} values - Existing CSS overrides.
 * @returns {object} New overrides, excluding resets.
 */
export function editField(field, value, skin, values) {
  const next = { ...values };
  const { name, numeric } = field;
  const { start, unit, resetUnit } = fieldDefaults(field, values, skin);
  if (numeric && !Number.isFinite(Number(value)))
    throw new Error('Enter a number.');
  if (raised.includes(name) && (Number(value) < 0 || Number(value) > 200))
    throw new Error('Enter 0 to 200%.');
  const keys = scaleGroups[name] ?? [name];
  const reset =
    value === '' ||
    (numeric ? Number(value) === start && unit === resetUnit : value === start);
  for (const key of keys) {
    delete next[key];
    if (reset) continue;
    let css = value;
    if (raised.includes(name)) css = shadow(key, Number(value));
    else if (numeric) {
      const amount =
        key === name
          ? Number(value)
          : (display(key, initial(key, skin), skin) * Number(value)) /
            field.start;
      css = literal(key, round(amount), unit);
    }
    next[key] = css;
  }
  return next;
}

/**
 * Copy explicit changes, listing the settings the new parent cannot use.
 * @param {object} values - Edited CSS values.
 * @param {string} skin - New parent.
 * @returns {object} Retained properties and human-readable names to report.
 */
export function switchParent(values, skin) {
  const available = new Set();
  for (const group of mainFields(skin)) {
    for (const field of group.fields) available.add(field.name);
  }
  for (const group of moreFields(skin).values()) {
    for (const field of group) available.add(field.name);
  }
  const dropped = [];
  const retained = {};
  const otherFont = initial('--ff-primary', skin === 'air' ? 'classic' : 'air');
  for (const [name, value] of Object.entries(values)) {
    const missingFont =
      types.get(name) === 'fontFamily' &&
      value === otherFont &&
      value !== initial('--ff-primary', skin);
    if (!available.has(name) || missingFont)
      dropped.push(primary.get(name) ?? title(name));
    else if (value !== initial(name, skin)) retained[name] = value;
  }
  return { dropped, retained };
}

/**
 * Keep usage examples tied to the generated reference.
 * @param {string} name - Primary setting.
 * @returns {string} Up to two reader names for its help line.
 */
function usage(name) {
  const names = new Set();
  for (const key of scaleGroups[name] ?? [name]) {
    for (const component of reference.get(key)?.components ?? []) {
      const label = labels.get(component);
      if (label) names.add(label);
    }
  }
  return [...names].slice(0, 2).join(', ');
}

/**
 * Only the active parent loads its font faces in Storybook and the build.
 * @param {string} skin - Starting skin.
 * @returns {Array} Label and CSS stack for each option.
 */
function fonts(skin) {
  const values = new Set([
    'Georgia, serif',
    'system-ui, sans-serif',
    'Arial, sans-serif',
    'Verdana, sans-serif',
    'monospace',
  ]);
  for (const name of ['--ff-primary', '--ff-secondary'])
    values.add(initial(name, skin));
  const options = [];
  for (const value of values) {
    options.push({ value, label: value.split(',')[0].replace(/['"]/gu, '') });
  }
  return options;
}

const roleOptions = [{ label: 'Use component default', value: '' }];
// The System fallback still supplies roles when no colorways are installed.
for (const { name, tier } of tokens.reference) {
  if (tier === 'role' && name.startsWith('--clr-') && !name.endsWith('-scheme'))
    roleOptions.push({
      label: title(name.slice(6)),
      value: 'var(' + name + ')',
    });
}

/**
 * Use one field definition for Twig, imports and edits.
 * @param {string} skin - Starting skin.
 * @param {string} variation - Light or dark.
 * @param {Array} config - Name, label, help and optional slider range.
 * @param {boolean} [advanced] - Include the CSS name in More Settings.
 * @returns {object} A numeric pair, select or freeform control.
 */
function field(skin, variation, config, advanced = false) {
  const [name, label, copy, min = 0, max = 100, step = 1] = config;
  const type = types.get(name);
  const used = advanced ? '' : usage(name);
  const base = {
    name,
    id: 'skin-builder-' + name.slice(2),
    label,
    help: used ? copy + ' · ' + used : copy,
    advanced,
  };
  if (type === 'color') return { ...base, start: '', options: roleOptions };
  const value =
    initial(name, skin, variation) || hookDefault(reference.get(name), skin);
  if (type === 'fontFamily')
    return { ...base, start: value, options: fonts(skin) };
  const start = display(name, value, skin);
  if (!Number.isFinite(start)) return { ...base, start: value };
  const unit = unitFor(name, value);
  const weight = unit === '' && !name.endsWith('z-index');
  let limit = max;
  if (advanced) {
    if (weight) limit = 900;
    else if (raised.includes(name) || name.startsWith('--lh-')) limit = 200;
    else if (unit === 'ms') limit = 1000;
    else if (unit === 'px' && name.includes('width')) limit = 1600;
  }
  return {
    ...base,
    numeric: true,
    start,
    unit,
    min: name.startsWith('--ls-') ? -5 : min,
    max: Math.max(limit, start),
    step: step > 1 && start % step !== 0 ? 1 : step,
  };
}

/**
 * The first five groups form the short path in the editor.
 * @param {string} skin - Starting skin.
 * @param {string} variation - Light or dark.
 * @returns {Array} Ordered groups of visible controls.
 */
export function mainFields(skin, variation) {
  const result = [];
  for (const [id, label, rows] of groups) {
    const fields = [];
    for (const row of rows) {
      if (skin === 'air' || !row[0].startsWith('--glass-'))
        fields.push(field(skin, variation, row));
    }
    result.push({ id, label, fields });
  }
  return result;
}

/**
 * Group remaining settings by token family or component. Shared hooks appear
 * once so the search results never duplicate an input ID.
 * @param {string} skin - Starting skin.
 * @param {string} [variation] - Light or dark.
 * @returns {Map<string, Array>} Groups for the advanced selector.
 */
export function moreFields(skin, variation) {
  const result = new Map();
  const seen = new Set(primary.keys());

  /**
   * Add a supported control once.
   * @param {string} group - Group label.
   * @param {string} name - CSS custom property.
   * @param {string} help - Field help.
   */
  function add(group, name, help) {
    if (seen.has(name) || !types.has(name)) return;
    seen.add(name);
    if (!result.has(group)) result.set(group, []);
    result
      .get(group)
      .push(field(skin, variation, [name, title(name), help], true));
  }
  for (const { name, tier, description, path } of reference.values()) {
    if (tier === 'skin') add(title(path[0]), name, description);
    else if (/^--(?:space-|content-width)/u.test(name))
      add('Spacing', name, description);
  }
  for (const hook of tokens.skins[skin]?.hooks ?? []) {
    if (typeof hook === 'string')
      add('Skin', hook, 'Override the skin default.');
    else add('Glass', hook.name, hook.description);
  }
  for (const entry of entries) {
    for (const name of Object.keys(entry.styling?.customProperties ?? {})) {
      const skins = entry.styling.customPropertySkins?.[name];
      if (skins?.length && !skins.includes(skin)) continue;
      const hint = name.endsWith('-radius') && reference.get(name)?.description;
      add(
        entry.title,
        name,
        hint || 'Override the ' + entry.title + ' default.',
      );
    }
  }
  return result;
}
