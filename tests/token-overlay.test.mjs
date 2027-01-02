/**
 * @file Verifies the project token overlay with the installed token loader.
 */

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import {
  copyFile,
  cp,
  mkdir,
  mkdtemp,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { load as parseYaml } from 'js-yaml';
import StyleDictionary from 'style-dictionary';
import { mergeBrandOverlay } from '../src/tokens/brand-overlay.mjs';
import {
  colorwayDirectory,
  readColorwaySources,
} from '../src/tokens/read-colorway-sources.mjs';
import { readTokenSource } from '../src/tokens/read-token-source.mjs';
import { writeColorwayMetadata } from '../src/tokens/colorway-metadata.mjs';
import { normalizeOverlayHooks } from '../src/util/overlay-hook-values.js';

const root = resolve(import.meta.dirname, '..');
const read = (path) => readFileSync(path, 'utf8');
const readJson = (path) => JSON.parse(read(path));

test('discovers installed colorways and falls back from a missing configured default', async (t) => {
  const project = await mkdtemp(join(tmpdir(), 'emulsify-colorways-'));
  t.after(() => rm(project, { recursive: true, force: true }));
  const colorwayDir = pathToFileURL(project + sep);
  const { colorwayNames, defaultColorway, palette } =
    await readColorwaySources(colorwayDir);
  assert.deepEqual(
    { colorwayNames, defaultColorway, palette },
    {
      colorwayNames: [],
      defaultColorway: '',
      palette: {},
    },
  );
  for (const name of ['sea-salt', 'blue-plate']) {
    await copyFile(
      join(root, 'src/colorways', `${name}.tokens.json`),
      join(project, `${name}.tokens.json`),
    );
  }
  await writeFile(
    join(project, 'colorways.json'),
    JSON.stringify({
      colorways: ['cast-iron', 'sea-salt'],
      defaultColorway: 'cast-iron',
    }),
  );
  const selected = await readColorwaySources(colorwayDir);
  assert.deepEqual(selected.colorwayNames, ['sea-salt', 'blue-plate']);
  assert.equal(selected.defaultColorway, 'sea-salt');
});

test('legacy sources and edited rosters are read without rewriting project files', async (t) => {
  const src = await mkdtemp(join(tmpdir(), 'emulsify-legacy-'));
  t.after(() => rm(src, { recursive: true, force: true }));
  const rootUrl = pathToFileURL(src + sep);
  const warnings = [];
  const warn = (message) => warnings.push(message);
  const legacy = join(src, 'themes');
  const current = join(src, 'colorways');
  await mkdir(legacy);
  await mkdir(current);
  await copyFile(
    join(root, 'src/colorways/blue-plate.tokens.json'),
    join(legacy, 'night-sky.tokens.json'),
  );
  const config = JSON.stringify({
    themes: ['cast-iron', 'night-sky'],
    defaultTheme: 'night-sky',
  });
  await writeFile(join(legacy, 'themes.json'), config);

  const readInstalled = async () =>
    readColorwaySources(await colorwayDirectory(rootUrl, warn), warn);
  const original = await readInstalled();
  assert.deepEqual(original.colorwayNames, ['night-sky']);
  assert.equal(original.defaultColorway, 'night-sky');
  assert.match(warnings.join('\n'), /src\/themes.*src\/colorways/);
  assert.match(warnings.join('\n'), /themes\.json.*colorways\.json/);
  assert.equal(read(join(legacy, 'themes.json')), config);

  await writeFile(join(current, 'colorways.json'), config);
  await assert.rejects(readInstalled, /both src\/themes and src\/colorways/);
  await rename(
    join(legacy, 'night-sky.tokens.json'),
    join(current, 'night-sky.tokens.json'),
  );
  await rename(join(legacy, 'themes.json'), join(current, 'themes.json'));
  await assert.rejects(readInstalled, /both themes.json and colorways.json/);
  await rm(join(current, 'themes.json'));
  warnings.length = 0;
  assert.deepEqual(await readInstalled(), original);
  assert.match(warnings.join('\n'), /colorways.json.*"themes".*"colorways"/);
  assert.match(
    warnings.join('\n'),
    /colorways.json.*"defaultTheme".*"defaultColorway"/,
  );
  assert.equal(read(join(current, 'colorways.json')), config);
});

test('legacy overlay aliases translate only in kit data and conflicting rosters fail', async () => {
  const source = await readTokenSource();
  const warnings = [];
  const warn = (message) => warnings.push(message);
  const foreign = {
    themes: ['keep'],
    defaultTheme: 'keep',
    $value: '{themes.vendor}',
  };
  const overlay = {
    themes: {
      'sea-salt': {
        light: {
          link: {
            $value: '{themes.cast-iron.light.link}',
            $extensions: { vendor: foreign },
          },
        },
      },
    },
    $extensions: {
      'org.emulsify': {
        themes: ['sea-salt', 'cast-iron'],
        defaultTheme: 'sea-salt',
        hooks: {
          themes: {
            'sea-salt': { light: { '--cta-color': 'var(--clr-heading)' } },
          },
        },
      },
      vendor: foreign,
    },
  };
  const copy = structuredClone(overlay);
  const built = mergeBrandOverlay(source, overlay, warn);
  assert.deepEqual(overlay, copy);
  assert.deepEqual(built.colorwayNames, ['sea-salt', 'cast-iron']);
  assert.equal(built.defaultColorway, 'sea-salt');
  assert.deepEqual(
    built.hookOverrides.colorways,
    overlay.$extensions['org.emulsify'].hooks.themes,
  );
  assert.ok(warnings.some((warning) => warning.includes('org.emulsify.hooks')));
  const base = readJson(join(root, 'src/base/tokens/tokens.json'));
  assert.deepEqual(
    normalizeOverlayHooks(built.hookOverrides, base).themes['sea-salt'].light,
    { '--cta-color': 'var(--clr-heading)' },
  );
  const { link } = built.tokens.colorways['sea-salt'].light;
  assert.equal(link.$value, '{colorways.cast-iron.light.link}');
  assert.deepEqual(link.$extensions.vendor, foreign);
  assert.match(warnings.join('\n'), /Token overlay.*"themes".*"colorways"/);
  assert.match(
    warnings.join('\n'),
    /org.emulsify.*"defaultTheme".*"defaultColorway"/,
  );
  assert.match(warnings.join('\n'), /\{themes\..*\{colorways\./);
  assert.throws(
    () => mergeBrandOverlay(source, { themes: {}, colorways: {} }),
    /both "themes" and "colorways"/,
  );
  assert.throws(
    () =>
      mergeBrandOverlay(source, {
        $extensions: {
          'org.emulsify': {
            defaultTheme: 'sea-salt',
            defaultColorway: 'cast-iron',
          },
        },
      }),
    /both "defaultTheme" and "defaultColorway"/,
  );
});

test('a brand overlay can rename, add and remove colorways and change their palette', async (t) => {
  const project = await mkdtemp(join(tmpdir(), 'emulsify-brand-'));
  t.after(() => rm(project, { recursive: true, force: true }));
  const sourceDir = join(project, 'src/tokens');
  await cp(join(root, 'src/tokens'), sourceDir, { recursive: true });
  await cp(join(root, 'src/colorways'), join(project, 'src/colorways'), {
    recursive: true,
  });
  await copyFile(
    join(import.meta.dirname, 'fixtures/tokens/brand.tokens.json'),
    join(sourceDir, 'brand.tokens.json'),
  );
  const source = await readTokenSource(pathToFileURL(sourceDir + sep));
  const { colorwayNames, defaultColorway, tokens } = source;
  assert.deepEqual(colorwayNames, [
    'forge',
    'blue-plate',
    'pilot-light',
    'pumice',
  ]);
  assert.equal(defaultColorway, 'forge');
  assert.deepEqual(Object.keys(tokens.colorways), colorwayNames);

  const dictionary = new StyleDictionary({ tokens, platforms: { css: {} } });
  const { allTokens } = await dictionary.getPlatformTokens('css');
  const link = allTokens.find(
    ({ path }) => path.join('.') === 'colorways.forge.light.link-hover',
  );
  assert.equal(link.$value, '#010d12');

  await cp(join(root, 'src/base/colors'), join(project, 'src/base/colors'), {
    recursive: true,
  });
  const banner = 'src/components/banner/banner.component.yml';
  await cp(join(root, banner), join(project, banner));
  const thirdParty = join(
    project,
    'src/components/header/header.component.yml',
  );
  await mkdir(join(project, 'src/components/header'), { recursive: true });
  const other =
    'props:\n  properties:\n    vendor__theme:\n      enum: [day, night]\n' +
    '    header__theme:\n      enum: [company, department]\n' +
    '    header__colorway:\n      enum: [blue, yellow]\n';
  await writeFile(thirdParty, other);
  await writeColorwayMetadata(project, colorwayNames, defaultColorway);
  assert.equal(read(thirdParty), other);
  const props = parseYaml(read(join(project, banner))).props.properties;
  assert.deepEqual(props.banner__colorway.enum, [...colorwayNames, null]);
  assert.ok(
    read(join(project, 'src/base/_colorways.twig')).includes(
      '{% macro default() %}forge{% endmacro %}',
    ),
  );
  const colors = read(join(project, 'src/base/colors/colors.stories.js'));
  assert.match(colors, /export const Pumice = colorStory\('pumice'\);/);
  assert.doesNotMatch(colors, /export const (?:CastIron|SeaSalt)/);
});

test('building the 19-role fixture derives each new role from the merged theme', async (t) => {
  const output = await mkdtemp(join(tmpdir(), 'emulsify-legacy-theme-'));
  t.after(() => rm(output, { recursive: true, force: true }));
  const fixture = join(
    import.meta.dirname,
    'fixtures/tokens/brand.tokens.json',
  );
  const original = readJson(fixture).themes;
  const report = execFileSync(
    process.execPath,
    ['src/tokens/build-tokens.mjs', '--overlay', fixture, '--out', output],
    { cwd: root, encoding: 'utf8' },
  );
  const { colorways, colorwayRoleValues } = readJson(
    join(output, 'tokens.json'),
  );
  for (const skin of ['air', 'classic']) {
    assert.ok(
      existsSync(join(output, 'base/skins', skin, '_tokens-skin.scss')),
    );
    assert.ok(
      !existsSync(join(output, 'skins', skin, 'base/_tokens-skin.scss')),
    );
  }
  for (const [name, theme] of Object.entries(original)) {
    for (const variation of ['light', 'dark']) {
      assert.equal(Object.keys(theme[variation]).length, 19);
      assert.match(
        report,
        new RegExp(
          `Derived ${name} ${variation} roles: highlight, highlight-text, signal, signal-text, deep, deep-highlight\\.`,
        ),
      );
      const palette = colorways[name][variation];
      const dark = colorways[name].dark;
      assert.deepEqual(
        [
          palette.highlight,
          palette['highlight-text'],
          palette.signal,
          palette['signal-text'],
          palette.deep,
          palette['deep-highlight'],
        ],
        [
          palette.link,
          palette.link,
          palette.primary,
          palette.heading,
          dark.background,
          dark['layer-2'],
        ],
      );
      assert.equal(
        colorwayRoleValues[name][variation]['deep-highlight'],
        colorwayRoleValues[name].dark['layer-2'],
      );
    }
  }
});

test('the brand overlay reports unknown tokens, missing roles and an invalid default', async () => {
  const source = await readTokenSource();
  const fixture = join(
    import.meta.dirname,
    'fixtures/tokens/brand.tokens.json',
  );
  const overlay = readJson(fixture);
  assert.throws(
    () => mergeBrandOverlay(source, { palette: { typo: { $value: '#fff' } } }),
    /Unknown token "palette.typo"/,
  );
  delete overlay.themes.forge.light.body;
  assert.throws(
    () => mergeBrandOverlay(source, overlay),
    /colorways\.forge\.light\.body/,
  );
  overlay.$extensions['org.emulsify'].defaultTheme = 'unlisted';
  assert.throws(
    () => mergeBrandOverlay(source, overlay),
    /Default colorway "unlisted" is not in org\.emulsify\.colorways/,
  );
});

test('a legacy Builder overlay compiles renamed and added colorways into the Twig and schema names', async (t) => {
  const project = await mkdtemp(join(tmpdir(), 'emulsify-builder-overlay-'));
  t.after(() => rm(project, { recursive: true, force: true }));
  const base = readJson(join(root, 'src/base/tokens/tokens.json'));
  const forge = readJson(join(root, 'src/colorways/cast-iron.tokens.json'));
  const grove = readJson(join(root, 'src/colorways/blue-plate.tokens.json'));
  grove.light.body.$value = '{palette.brand.1000}';
  const overlay = join(project, 'brand.tokens.json');
  await writeFile(
    overlay,
    JSON.stringify({
      colorways: { forge, grove },
      $extensions: {
        'org.emulsify': {
          colorways: ['forge', 'grove'],
          defaultColorway: 'forge',
        },
      },
    }),
  );
  const { tokens, colorwayNames, defaultColorway } = await readTokenSource(
    undefined,
    { overlay },
  );
  assert.deepEqual(colorwayNames, ['forge', 'grove']);
  assert.equal(defaultColorway, 'forge');

  const dictionary = new StyleDictionary({ tokens, platforms: { css: {} } });
  const { allTokens } = await dictionary.getPlatformTokens('css');
  assert.equal(
    allTokens.find(
      ({ path }) => path.join('.') === 'colorways.grove.light.body',
    ).$value,
    base.reference.find(({ name }) => name === '--pal-brand-1000').value,
  );

  const container = 'src/layout/container/container.yml';
  await Promise.all([
    cp(join(root, container), join(project, container)),
    cp(join(root, 'src/base/colors'), join(project, 'src/base/colors'), {
      recursive: true,
    }),
  ]);
  await writeColorwayMetadata(project, colorwayNames, defaultColorway);
  const { container__colorway: colorway } = parseYaml(
    read(join(project, container)),
  ).props.properties;
  assert.deepEqual(colorway.enum, ['forge', 'grove', null]);
  const twig = read(join(project, 'src/base/_colorways.twig'));
  assert.ok(twig.includes('{% macro default() %}forge{% endmacro %}'));
  assert.ok(twig.includes('{% macro names() %}forge grove{% endmacro %}'));
});
