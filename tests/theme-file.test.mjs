/**
 * @file Checks portable CSS theme and skin settings validation and token resolution.
 */

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import {
  parseSkinSettingsFile,
  writeSkinSettingsFile,
} from '../src/util/skin-settings-file.js';
import {
  parseThemeFile,
  resolveThemeFile,
  writeThemeFile,
} from '../src/util/theme-file.js';

const generated = new URL('../src/base/tokens/', import.meta.url);
const tokens = JSON.parse(
  await readFile(new URL('tokens.json', generated), 'utf8'),
);
const base = (
  await Promise.all(
    ['_custom-properties.scss', '_colorway-properties.scss'].map((file) =>
      readFile(new URL(file, generated), 'utf8'),
    ),
  )
).join('');
const header = '/* Emulsify theme: Custom Brand (UI Kit 2.0.0) */\n';
const css = (source) => parseThemeFile(header + source, tokens);

test('theme CSS round trips root palette tokens and scoped colour role remaps', () => {
  const theme = css(`
    :root {
      /* Replace only the darker end of the brand ramp. */
      --pal-brand-800: #265d2d;
    }
    [data-component-colorway~='blue-plate'][data-component-colorway~="dark"] {
      --clr-link: var(--pal-brand-100);
    }
  `);
  assert.equal(theme.name, 'Custom Brand');
  assert.equal(theme.version, '2.0.0');
  assert.deepEqual(theme.root, {
    '--pal-brand-800': '#265d2d',
  });
  assert.deepEqual(theme.themes, {
    'blue-plate': { dark: { '--clr-link': 'var(--pal-brand-100)' } },
  });
  assert.deepEqual(
    parseThemeFile(writeThemeFile(theme, tokens), tokens),
    theme,
  );
});

test('theme CSS directs noncolour tokens and hooks to skin settings', () => {
  for (const [name, value] of Object.entries({
    '--ff-heading': 'Georgia, serif',
    '--r-md': '5px',
    '--space-24': '2rem',
    '--mo-duration': '100ms',
    '--el-flat': 'none',
    '--op-10': '0.25',
    '--cta-color': '#111',
  })) {
    assert.throws(
      () => css(`:root { ${name}: ${value}; }`),
      /skin settings file/iu,
    );
  }
  assert.throws(
    () =>
      css(
        '[data-component-colorway~="blue-plate"][data-component-colorway~="light"] { --cta-color: #111; }',
      ),
    /skin settings/iu,
  );
  assert.throws(
    () => css(':root { --clr-link: #111; }'),
    /only palette tokens/iu,
  );
  assert.throws(
    () =>
      css(
        '[data-component-colorway~="blue-plate"][data-component-colorway~="light"] { --clr-scheme: dark; }',
      ),
    /selected Container Colorway Variation/iu,
  );
});

test('theme CSS rejects selectors, non-token declarations and unsupported priorities', () => {
  for (const selector of [
    'main',
    ':root, main',
    ':root main',
    '[data-component-colorway~="dark"]',
    '[data-component-colorway="blue-plate"][data-component-colorway="light"]',
    '@layer emulsify.tokens',
  ]) {
    assert.throws(
      () => css(selector + ' { --clr-link: #111; }'),
      /unsupported theme selector/iu,
    );
  }
  assert.throws(
    () =>
      css(
        '[data-component-theme~="blue-plate"][data-component-theme~="light"] { --clr-body: #111; }',
      ),
    /replace data-component-theme with data-component-colorway/iu,
  );
  assert.throws(() => css('@import "theme.css";'), /invalid css/iu);
  assert.throws(
    () => css(':root { color: red; }'),
    /only CSS custom properties/iu,
  );
  assert.throws(
    () => css(':root { --clr-link: #111 ! /* comment */ IMPORTANT; }'),
    /!important/iu,
  );
  assert.throws(
    () => css(':root { --clr-link: #111 !\\69mportant; }'),
    /!important/iu,
  );
  assert.throws(
    () =>
      css(
        '[data-component-colorway~="blue-plate"][data-component-colorway~="light"] { --pal-brand-100: #fff; }',
      ),
    /only role tokens/iu,
  );
  assert.throws(() => parseThemeFile(':root {}', tokens), /theme header/iu);
  assert.throws(
    () =>
      writeThemeFile(
        {
          name: 'A',
          version: '2.0.0',
          root: { '--clr-link': '#111; --clr-body: #fff' },
        },
        tokens,
      ),
    /cannot serialize/iu,
  );
});

test('theme CSS suggests corrections for unknown token and theme names', () => {
  assert.throws(
    () => css(':root { --pal-brnad-800: #111; }'),
    /did you mean --pal-brand-800/iu,
  );
  assert.throws(
    () =>
      css(
        '[data-component-colorway~="blue-plte"][data-component-colorway~="dark"] { --clr-link: #fff; }',
      ),
    /did you mean blue-plate/iu,
  );
});

test('a theme override resolves palette chains, fallbacks, and scope-specific color roles', () => {
  const theme = css(
    ':root { --pal-brand-800: var(--pal-brand-700); --pal-brand-700: #111;' +
      ' --pal-brand-600: var(--absent, var(--pal-brand-700)); }' +
      ' [data-component-colorway~="cast-iron"][data-component-colorway~="dark"] { --clr-link: var(--pal-brand-800); }',
  );
  const built = resolveThemeFile(base, tokens);
  const result = resolveThemeFile(base, tokens, theme);
  assert.equal(
    Object.keys(result.root).some((name) => name.startsWith('--clr-')),
    false,
  );
  assert.equal(result.themes['cast-iron'].light['--clr-link'], '#111111');
  assert.equal(result.root['--pal-brand-600'], '#111111');
  assert.equal(result.themes['cast-iron'].dark['--clr-link'], '#111111');
  assert.equal(
    result.themes['sea-salt'].dark['--clr-link'],
    built.themes['sea-salt'].dark['--clr-link'],
  );
  assert.equal(
    result.themes['cast-iron'].dark['--clr-layer'],
    result.themes['cast-iron'].dark['--clr-layer-1'],
  );

  for (const source of [
    ':root { --pal-brand-800: var(--pal-brand-800); }',
    ':root { --pal-brand-800: var(--pal-white, var(--pal-brand-800)); }',
    ':root { --pal-brand-800: var(--pal-brand-700); --pal-brand-700: var(--pal-brand-800); }',
  ]) {
    assert.throws(
      () => resolveThemeFile(base, tokens, css(source)),
      /circular token reference/iu,
    );
  }
  assert.throws(
    () =>
      resolveThemeFile(
        base,
        tokens,
        css(':root { --pal-brand-800: var(--oops); }'),
      ),
    /undefined token or hook --oops/iu,
  );
});

test('a System hook at the root stays outside named colorway calculations', () => {
  const project = base + ':root { --cta-color: var(--clr-link); }';
  assert.deepEqual(
    resolveThemeFile(project, tokens),
    resolveThemeFile(base, tokens),
  );
});

test('tokens:check rejects a CSS theme when a resolved foreground fails contrast', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'emulsify-theme-check-test-'));
  const file = join(directory, 'poor-contrast.css');
  try {
    await writeFile(
      file,
      header +
        '[data-component-colorway~="cast-iron"][data-component-colorway~="light"] { --clr-link: var(--pal-white); }\n',
    );
    const result = spawnSync(
      process.execPath,
      ['src/tokens/check-tokens.mjs', '--theme', file],
      { encoding: 'utf8' },
    );
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stdout, /cast-iron/u);
    assert.match(result.stderr, /token contrast checks failed/u);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('tokens:check tests dark ink on deep surfaces even in a light variation', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'emulsify-deep-contrast-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const file = join(directory, 'bright-deep-surface.css');
  await writeFile(
    file,
    header +
      ':root { --pal-support-900: #fcfcfc; }\n' +
      '[data-component-colorway~="cast-iron"][data-component-colorway~="light"] { --clr-deep: var(--pal-white); }\n',
  );

  const result = spawnSync(
    process.execPath,
    ['src/tokens/check-tokens.mjs', '--theme', file],
    { encoding: 'utf8' },
  );
  assert.equal(result.status, 1, result.stderr);
  assert.match(
    result.stdout,
    /cast-iron[^\n]+light[^\n]+dark body #ffffff[^\n]+deep #ffffff/u,
  );
  assert.match(result.stdout, /dark heading[^\n]+deep-highlight #fcfcfc/u);
  assert.match(result.stderr, /token contrast checks failed/u);
});

const settingsContext = {
  tokens: {
    ...tokens,
    skins: {
      studio: {
        hooks: [{ name: '--studio-ink', type: 'color' }, '--studio-blur'],
      },
    },
  },
  components: JSON.parse(
    await readFile(
      new URL('../src/components/components.json', import.meta.url),
      'utf8',
    ),
  ),
};
const settingsHeader =
  '/* emulsify-skin-settings: {"skin":"none","version":"2.0.0","settings":{}} */\n';
const settingsCss = (source) =>
  parseSkinSettingsFile(settingsHeader + source, settingsContext);

test('skin settings round trip skin metadata, foundation tokens, and documented hooks', () => {
  const draft = {
    skin: 'studio',
    version: '2.0.0',
    settings: { density: 0.875, note: 'closing comment */ stays in data' },
    root: {
      '--ff-heading': "'Source Serif 4', Georgia, serif",
      '--space-section': 'var(--space-48)',
      '--content-width': '60rem',
      '--cta-color': 'var(--clr-link)',
      '--studio-ink':
        'color-mix(in oklch shorter hue, var(--clr-body) 75%, transparent)',
      '--studio-blur': '8px',
      '--el-raised': 'none',
      '--el-modal':
        '0 2px 4px #0002, 0 8px 20px -2px light-dark(rgb(0 0 0 / 12%), rgb(0 0 0 / 36%))',
    },
  };
  assert.deepEqual(
    parseSkinSettingsFile(
      writeSkinSettingsFile(draft, settingsContext),
      settingsContext,
    ),
    draft,
  );
  assert.equal(settingsCss(':root {}').skin, 'none');
});

test('skin settings accept the Air settle curve and keep existing curves cubic', () => {
  const settle = tokens.reference.find(
    ({ name }) => name === '--mo-easing-settle',
  );
  const curve = settle.value.air;
  const stops = curve.slice(7, -1).split(',').map(Number);
  assert.ok(stops.length >= 20);
  assert.equal(stops[0], 0);
  assert.equal(stops.at(-1), 1);
  const peak = Math.max(...stops);
  assert.ok(peak > 1 && peak <= 1.03);
  const index = stops.indexOf(peak);
  for (let i = 1; i < stops.length; i++) {
    assert.ok(i <= index ? stops[i] > stops[i - 1] : stops[i] < stops[i - 1]);
  }
  for (const value of [curve, settle.value.classic]) {
    const parsed = settingsCss(':root { --mo-easing-settle: ' + value + '; }');
    assert.equal(parsed.root['--mo-easing-settle'], value);
  }
  for (const value of [
    'linear(1)',
    'linear(0, , 1)',
    'linear(0, var(--x), 1)',
    'cubic-bezier(2,0,1,1)',
  ]) {
    assert.throws(
      () => settingsCss(':root { --mo-easing-settle: ' + value + '; }'),
      /--mo-easing-settle requires/,
    );
  }
  assert.throws(
    () => settingsCss(':root { --mo-easing: ' + curve + '; }'),
    /valid cubicBezier/,
  );
});

test('skin settings rebind role hooks at every Container without permitting new overrides', () => {
  const root = {
    '--cta-background-color': 'var(--clr-link)',
    '--studio-ink': 'color-mix(in srgb, var(--clr-heading) 70%, transparent)',
    '--r-md': '1rem',
  };
  const css = writeSkinSettingsFile(
    { skin: 'studio', version: '2.0.0', root },
    settingsContext,
  );
  const [legacy, local] = css.split(':where([data-component-colorway])');
  assert.match(local, /--cta-background-color: var\(--clr-link\)/u);
  assert.match(local, /--studio-ink: color-mix/u);
  assert.doesNotMatch(local, /--r-md/u);
  assert.deepEqual(parseSkinSettingsFile(css, settingsContext).root, root);
  assert.deepEqual(parseSkinSettingsFile(legacy, settingsContext).root, root);
  for (const altered of [
    local.replace('--clr-link', '--clr-body'),
    local.replace('}', '--r-md: 2rem; }'),
    '{}',
  ]) {
    assert.throws(
      () => parseSkinSettingsFile(css.replace(local, altered), settingsContext),
      /repeat exactly/u,
    );
  }
});

test('skin settings reject unknown names, lighting overrides, and nonportable declarations', () => {
  for (const [css, error] of [
    [':root { --r-mdd: 4px; }', /did you mean --r-md/iu],
    [':root { --r-md: round; }', /requires a valid dimension/iu],
    [':root { --el-modal: 0 5px -1px black; }', /requires a valid shadow/iu],
    [':root { --el-modal: 0 5px 1px red; }', /requires a valid shadow/iu],
    [':root { --el-modal: 0 5px url(unsafe); }', /without asset URLs/iu],
    [':root { --cta-colour: var(--clr-link); }', /did you mean --cta-color/iu],
    [':root { --pal-brand-800: #222; }', /unknown skin token or hook/iu],
    [':root { --clr-link: #fff; }', /unknown skin token or hook/iu],
    [':root { color: red; }', /only CSS custom properties/iu],
    [':root { --r-md: 1rem !important; }', /!important/iu],
    [':root { --cta-gap: url("//example.com/track"); }', /asset URLs/iu],
    [
      ':root { --cta-gap: url("//example.com/track"); --cta-gap: 1rem; }',
      /duplicate declaration/iu,
    ],
    ['main { --r-md: 1px; }', /use :root/iu],
    ['@layer tokens { :root { --r-md: 1px; } }', /invalid CSS/iu],
  ])
    assert.throws(() => settingsCss(css), error);
});

test('old Banner settings migrate without changing the Offcanvas modal radius', () => {
  const legacy = `:root {
    --banner-media-radius: var(--r-lg);
    --offcanvas-border-radius: 2rem;
  }`;
  const read = (source) =>
    parseSkinSettingsFile(settingsHeader + source, settingsContext, {
      migrate: true,
    });
  assert.throws(() => settingsCss(legacy), /Remove --banner-media-radius/u);
  const migrated = read(legacy);
  assert.match(migrated.notice, /--banner-media-radius/u);
  assert.deepEqual(migrated.root, { '--offcanvas-border-radius': '2rem' });
  assert.doesNotMatch(
    writeSkinSettingsFile(migrated, settingsContext),
    /--banner-media-radius/u,
  );
  assert.throws(
    () => read(legacy.replace('var(--r-lg)', 'url(./asset.svg)')),
    /Remove --banner-media-radius/u,
  );
});

test('the settings checker retires both lens hooks and rejects every asset URL', () => {
  for (const size of ['', '-large']) {
    const hook = `--glass-lens${size}`;
    assert.throws(
      () => settingsCss(`:root { ${hook}: url(#emulsify-lens${size}); }`),
      /Remove --glass-lens.*automatically/u,
    );
    assert.throws(
      () => settingsCss(`:root { ${hook}: none; }`),
      /Remove --glass-lens/u,
    );
  }
  for (const value of [
    'url(#emulsify-lens)',
    'url(#emulsify-lens-large)',
    'url(./lens.svg#emulsify-lens)',
    'URL(https://example.com/lens.svg#emulsify-lens)',
    'src("#emulsify-lens")',
    'image-set("example.png" 1x)',
  ]) {
    assert.throws(
      () => settingsCss(`:root { --studio-blur: ${value}; }`),
      /without asset URLs/iu,
    );
  }
});

test('legacy settings migration rejects changed fragments and invalid neighboring declarations', () => {
  const read = (source) =>
    parseSkinSettingsFile(settingsHeader + source, settingsContext, {
      migrate: true,
    });
  const old = '--glass-lens: url(#emulsify-lens);';
  for (const value of [
    'url(#emulsify-lens-large)',
    'url(https://example.com/lens.svg#emulsify-lens)',
    'url(#emulsify-lens) url(./other.svg)',
  ])
    assert.throws(() => read(`:root { --glass-lens: ${value}; }`), /Remove/u);
  assert.throws(
    () => read(`:root { ${old} } :root { ${old} }`),
    /Duplicate declaration/u,
  );
  assert.throws(
    () => read(`:root { ${old} --studio-blur: url(#emulsify-lens); }`),
    /without asset URLs/u,
  );
});

test('skin settings colour hooks accept roles and reject literal or unknown colours', () => {
  for (const value of [
    'var(--clr-link)',
    'color-mix(in srgb, var(--clr-background), currentColor)',
    'color-mix(in srgb, transparent, var(--clr-background) 50%)',
  ])
    assert.equal(
      settingsCss(`:root { --cta-color: ${value}; }`).root['--cta-color'],
      value,
    );

  for (const value of [
    '#fff',
    'var(--pal-brand-800)',
    'var(--clr-unknown)',
    'var(--clr-link, #555)',
    'color-mix(in srgb, var(--clr-link), red)',
    'color-mix(in srgb, transparent, currentColor)',
    'color-mix(in srgb, var(--clr-link) 120%, transparent)',
  ])
    assert.throws(
      () => settingsCss(`:root { --cta-color: ${value}; }`),
      /requires a colour role/iu,
    );
  assert.throws(
    () => settingsCss(':root { --forms-control-border: red; }'),
    /requires a colour role/iu,
  );
  assert.throws(
    () => settingsCss(':root { --studio-ink: red; }'),
    /requires a colour role/iu,
  );
});

test('tokens:check validates skin settings and keeps its audit modes exclusive', async () => {
  const directory = await mkdtemp(
    join(tmpdir(), 'emulsify-settings-check-test-'),
  );
  const file = join(directory, 'settings.css');
  const check = (...args) =>
    spawnSync(
      process.execPath,
      ['src/tokens/check-tokens.mjs', '--settings', file, ...args],
      { encoding: 'utf8' },
    );
  try {
    await writeFile(
      file,
      await readFile(
        new URL('./fixtures/skin-settings.css', import.meta.url),
        'utf8',
      ),
    );
    const valid = check();
    assert.equal(valid.status, 0, valid.stderr);
    assert.match(valid.stdout, /skin settings for none are valid/iu);
    assert.match(check('--theme', file).stderr, /choose one of/iu);

    await writeFile(file, settingsHeader + ':root { --cta-color: red; }');
    const invalid = check();
    assert.equal(invalid.status, 1);
    assert.match(invalid.stderr, /requires a colour role/iu);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
