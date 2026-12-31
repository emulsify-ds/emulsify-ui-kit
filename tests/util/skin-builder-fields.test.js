/**
 * @file Checks the settings shared by the form, the preview and skin:new.
 * @jest-environment node
 */

import {
  cardSettings,
  context,
  editField,
  fieldDefaults,
  fieldValue,
  mainFields,
  moreFields,
  shadowDefaults,
  switchParent,
} from '../../src/util/skin-builder-fields.js';
import { validateSkinFile } from '../../src/util/skin-file.js';
import { allowedProperties } from '../../src/util/skin-settings-file.js';

const { tokens } = context;
const contract = new Map(tokens.reference.map((token) => [token.name, token]));

function checkDownload(skin, changes) {
  const file = {
    name: 'harbor',
    label: 'Harbor',
    extends: skin,
    version: context.components.version,
    tokens: {},
    settings: {},
  };
  for (const [name, value] of Object.entries(changes)) {
    const map =
      contract.get(name)?.tier === 'skin' ? file.tokens : file.settings;
    map[name] = value;
  }
  expect(validateSkinFile(file, context)).toBe(file);
}

function fields(skin, variation = 'light') {
  const main = mainFields(skin, variation).flatMap((group) => group.fields);
  const more = [...moreFields(skin, variation).values()].flat();
  return new Map([...main, ...more].map((field) => [field.name, field]));
}

test.each([
  ['air', 26],
  ['classic', 23],
])(
  '%s controls round-trip through the portable format and reset together',
  (skin, count) => {
    const main = mainFields(skin, 'light').flatMap((group) => group.fields);
    expect(main).toHaveLength(count);
    let edits = {};
    for (const field of main) {
      expect(field.label).not.toContain('--');
      expect(field.help).toBeTruthy();
      expect(editField(field, field.start, skin, {})).toEqual({});
      const value = field.numeric ? field.start + 2 : 'Georgia, serif';
      edits = editField(field, value, skin, edits);
      expect(fieldValue(field, edits, skin)).toBe(value);
    }
    checkDownload(skin, edits);
    for (const field of main) edits = editField(field, '', skin, edits);
    expect(edits).toEqual({});
  },
);

test('linked sizes, gaps and times use editor units and preserve their proportions', () => {
  const all = fields('classic');
  const edit = (name, value) => editField(all.get(name), value, 'classic', {});
  expect(all.get('--mo-duration-feedback')).toMatchObject({
    start: 333,
    unit: 'ms',
  });
  expect(edit('--mo-duration-feedback', 450)).toEqual({
    '--mo-duration-feedback': '450ms',
  });
  expect(edit('--mo-distance-md', 12)).toEqual({
    '--mo-distance-sm': '6px',
    '--mo-distance-md': '12px',
    '--mo-distance-lg': '24px',
  });
  expect(edit('--space-16', 20)).toMatchObject({
    '--space-2': '0.15625rem',
    '--space-16': '1.25rem',
    '--space-120': '9.375rem',
  });
  expect(edit('--space-16', 20)).not.toHaveProperty('--space-section');
  expect(edit('--fs-body', 27)).toMatchObject({
    '--fs-caption': '1.3125rem',
    '--fs-body': '1.6875rem',
  });
  expect(edit('--fs-h1', 72)).toMatchObject({
    '--fs-h5': '1.96875rem',
    '--fs-h4-min': '1.875rem',
    '--fs-h1-min': '3.1875rem',
    '--fs-h1': '4.5rem',
  });
  expect(edit('--lh-h1', 180)).toMatchObject({
    '--lh-h5': '1.8',
    '--lh-heading-h1': '1.2',
  });
  expect(edit('--r-md', 12)).toEqual({ '--r-md': '0.75rem' });
  expect(edit('--bw-sm', 1.5)).toEqual({ '--bw-sm': '1.5px' });
  expect(edit('--content-width', 1920)).toEqual({
    '--content-width': '120rem',
  });
  expect(edit('--ff-primary', 'Georgia, serif')).toEqual({
    '--ff-primary': 'Georgia, serif',
    '--ff-body': 'Georgia, serif',
  });
});

test.each([
  ['air', 'classic'],
  ['classic', 'air'],
])(
  'only offers fonts loaded by %s and reports unavailable faces on switch',
  (skin, other) => {
    const active = fields(skin).get('--ff-primary');
    const next = fields(other).get('--ff-primary');
    const fonts = active.options.map((option) => option.value);
    expect(fonts).toContain(active.start);
    expect(fonts).not.toContain(next.start);
    expect(
      switchParent(
        {
          '--ff-secondary': active.start,
          '--ff-heading': 'Georgia, serif',
        },
        other,
      ),
    ).toEqual({
      dropped: ['Accent Font'],
      retained: { '--ff-heading': 'Georgia, serif' },
    });
  },
);

test('switching parent identifies every lost setting, including component-specific hooks', () => {
  const air = fields('air', 'dark');
  expect(air.get('--glass-opacity')).toMatchObject({ start: 88, unit: '%' });
  const values = {
    '--glass-opacity': '87%',
    '--glass-blur': '8px',
    '--teaser-padding': '1rem',
    '--r-md': '1rem',
    '--cta-background-color': 'var(--clr-link)',
  };
  const { dropped, retained } = switchParent(values, 'classic');
  expect(dropped).toEqual(['Glass Tint', 'Glass Blur', 'Teaser Padding']);
  expect(retained).toEqual({
    '--r-md': '1rem',
    '--cta-background-color': 'var(--clr-link)',
  });
  expect(switchParent(values, 'air')).toEqual({
    dropped: [],
    retained: values,
  });
  checkDownload('classic', retained);
});

test('hook values and resets follow the edited tokens they depend on', () => {
  const all = fields('air');
  const radius = all.get('--cta-border-radius');
  let values = editField(all.get('--r-md'), 18, 'air', {});
  expect(fieldValue(radius, values, 'air')).toBe(18);
  values = editField(radius, 10, 'air', values);
  expect(values['--cta-border-radius']).toBe('0.625rem');
  expect(fieldValue(radius, values, 'air')).toBe(10);
  expect(fieldDefaults(radius, values, 'air')).toEqual({
    start: 18,
    unit: 'px',
    resetUnit: 'px',
  });
  values = editField(radius, 18, 'air', values);
  expect(values).not.toHaveProperty('--cta-border-radius');
  values = editField(all.get('--space-16'), 20, 'air', values);
  expect(fieldValue(all.get('--cta-gap'), values, 'air')).toBe(10);
  expect(fieldValue(all.get('--space-section'), values, 'air')).toBe(40);
  values = editField(all.get('--fs-h1'), 72, 'air', values);
  expect(fieldValue(all.get('--ls-h1'), values, 'air')).toBe(-1.44);
  checkDownload('air', values);
});

test('live aliases follow the right parent and leave other scales independent', () => {
  const air = fields('air');
  const classic = fields('classic');
  const edits = {
    '--ff-body': 'Arial, sans-serif',
    '--ff-secondary': 'Georgia, serif',
    '--mo-duration': '480ms',
    '--space-8': '0.625rem',
  };
  const read = (name) => [
    fieldValue(air.get(name), edits, 'air'),
    fieldValue(classic.get(name), edits, 'classic'),
  ];
  expect(read('--ff-body-role')).toEqual([
    'Arial, sans-serif',
    'Georgia, serif',
  ]);
  expect(read('--stats-group-duration')).toEqual([560, 480]);
  expect(read('--mo-distance-md')).toEqual([8, 10]);
  expect(
    editField(classic.get('--mo-distance-md'), 12, 'classic', edits),
  ).toMatchObject({ '--mo-distance-sm': '6px', '--mo-distance-lg': '24px' });
});

test.each(['--back-to-top-border-radius', '--video-border-radius-play'])(
  '%s retains the edited unit across parent switches until reset',
  (name) => {
    const air = fields('air').get(name);
    const classic = fields('classic').get(name);
    const { retained } = switchParent(editField(air, 12, 'air', {}), 'classic');
    expect(fieldDefaults(classic, retained, 'classic')).toEqual({
      start: 50,
      unit: 'px',
      resetUnit: '%',
    });
    const edited = editField(classic, 50, 'classic', retained);
    expect(edited[name]).toBe('3.125rem');
    checkDownload('classic', edited);
    const reset = editField(classic, '', 'classic', edited);
    expect(fieldDefaults(classic, reset, 'classic').unit).toBe('%');
    const percent = switchParent(
      editField(classic, 35, 'classic', reset),
      'air',
    ).retained;
    expect(fieldDefaults(air, percent, 'air')).toEqual({
      start: 10,
      unit: '%',
      resetUnit: 'px',
    });
    expect(editField(air, 10, 'air', percent)[name]).toBe('10%');
    checkDownload('air', percent);
  },
);

test('only edited Classic shadows opt Teaser into the raised roles', () => {
  expect(cardSettings('air', shadowDefaults)).toEqual({});
  expect(cardSettings('classic', {})).toEqual({});
  const settings = cardSettings('classic', shadowDefaults);
  expect(settings).toEqual({
    '--teaser-box-shadow': 'var(--el-raised)',
    '--teaser-box-shadow-hover': 'var(--el-lifted)',
  });
  checkDownload('classic', { ...settings, ...shadowDefaults });
});

test('a Classic-only install scales all four Air recipes without changing the source', () => {
  const air = tokens.skins.air;
  try {
    delete tokens.skins.air;
    for (const [name, value] of Object.entries(shadowDefaults)) {
      expect(contract.get(name).value.air).toBe(value);
      delete contract.get(name).value.air;
    }
    const field = fields('classic').get('--el-raised');
    expect(field.start).toBe(0);
    expect(editField(field, 100, 'classic', {})).toEqual(shadowDefaults);
    const double = editField(field, 200, 'classic', {});
    expect(double['--el-modal']).toContain('100%');
    expect(fieldValue(field, double, 'classic')).toBe(200);
    checkDownload('classic', double);
    expect(() => editField(field, 201, 'classic', {})).toThrow(/0 to 200%/u);
  } finally {
    tokens.skins.air = air;
    for (const [name, value] of Object.entries(shadowDefaults))
      contract.get(name).value.air = value;
  }
});

test('advanced controls cover allowed properties once, and preserve compound CSS', () => {
  const main = mainFields('air', 'light').flatMap((group) => group.fields);
  const advanced = [...moreFields('air', 'light').values()].flat();
  const all = fields('air');
  expect(all.size).toBe(main.length + advanced.length);
  expect(new Set(all.keys())).toEqual(
    new Set(allowedProperties(context).keys()),
  );
  expect(all.get('--offcanvas-border-radius').help).toMatch(
    /only to centered modals/u,
  );
  expect(all.get('--cta-border-radius')).toMatchObject({
    start: 10,
    unit: 'px',
  });
  expect(fields('classic').get('--cta-border-radius')).toMatchObject({
    start: 4,
    unit: 'px',
  });
  expect(all.get('--offcanvas-modal-width')).toMatchObject({
    start: 768,
    unit: 'px',
  });
  expect(all.get('--stats-group-duration')).toMatchObject({
    start: 560,
    unit: 'ms',
  });
  expect(all.get('--cta-background-color').options).toContainEqual({
    label: 'Link',
    value: 'var(--clr-link)',
  });
  expect(all.get('--teaser-box-shadow').numeric).toBeUndefined();
  expect(all.get('--mo-easing').numeric).toBeUndefined();
  const edits = {};
  for (const field of advanced) {
    const value = field.numeric
      ? field.start + 1
      : field.options?.at(-1)?.value;
    if (value === undefined) continue;
    const change = editField(field, value, 'air', {});
    if (field.numeric)
      expect(fieldValue(field, change, 'air')).toBeCloseTo(value, 4);
    else expect(fieldValue(field, change, 'air')).toBe(value);
    Object.assign(edits, change);
  }
  checkDownload('air', edits);
});
