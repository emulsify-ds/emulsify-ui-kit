/**
 * @file Verifies the project token overlay with the installed token loader.
 */

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { copyFile, cp, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { load as parseYaml } from 'js-yaml';
import StyleDictionary from 'style-dictionary';
import { mergeBrandOverlay } from '../src/tokens/brand-overlay.mjs';
import { readThemeSources } from '../src/tokens/read-theme-sources.mjs';
import { readTokenSource } from '../src/tokens/read-token-source.mjs';
import { writeThemeMetadata } from '../src/tokens/theme-metadata.mjs';
import { exportBuilderOverlay } from '../src/util/storybook-theme-file.js';

const root = resolve(import.meta.dirname, '..');
const read = (path) => readFileSync(path, 'utf8');
const readJson = (path) => JSON.parse(read(path));

test('discovers installed themes and falls back from a missing configured default', async (t) => {
  const project = await mkdtemp(join(tmpdir(), 'emulsify-themes-'));
  t.after(() => rm(project, { recursive: true, force: true }));
  const themeDir = pathToFileURL(project + sep);
  const { themeNames, defaultTheme, palette } =
    await readThemeSources(themeDir);
  assert.deepEqual(
    { themeNames, defaultTheme, palette },
    {
      themeNames: [],
      defaultTheme: '',
      palette: {},
    },
  );
  for (const name of ['sea-salt', 'blue-plate']) {
    await copyFile(
      join(root, 'src/themes', `${name}.tokens.json`),
      join(project, `${name}.tokens.json`),
    );
  }
  await writeFile(
    join(project, 'themes.json'),
    JSON.stringify({
      themes: ['cast-iron', 'sea-salt'],
      defaultTheme: 'cast-iron',
    }),
  );
  const selected = await readThemeSources(themeDir);
  assert.deepEqual(selected.themeNames, ['sea-salt', 'blue-plate']);
  assert.equal(selected.defaultTheme, 'sea-salt');
});

test('a brand overlay can rename, add and remove themes and change their palette', async (t) => {
  const project = await mkdtemp(join(tmpdir(), 'emulsify-brand-'));
  t.after(() => rm(project, { recursive: true, force: true }));
  const sourceDir = join(project, 'src/tokens');
  await cp(join(root, 'src/tokens'), sourceDir, { recursive: true });
  await cp(join(root, 'src/themes'), join(project, 'src/themes'), {
    recursive: true,
  });
  await copyFile(
    join(import.meta.dirname, 'fixtures/tokens/brand.tokens.json'),
    join(sourceDir, 'brand.tokens.json'),
  );
  const source = await readTokenSource(pathToFileURL(sourceDir + sep));
  const { themeNames, defaultTheme, tokens } = source;
  assert.deepEqual(themeNames, [
    'forge',
    'blue-plate',
    'pilot-light',
    'pumice',
  ]);
  assert.equal(defaultTheme, 'forge');
  assert.deepEqual(Object.keys(tokens.themes), themeNames);

  const dictionary = new StyleDictionary({ tokens, platforms: { css: {} } });
  const { allTokens } = await dictionary.getPlatformTokens('css');
  const link = allTokens.find(
    ({ path }) => path.join('.') === 'themes.forge.light.link-hover',
  );
  assert.equal(link.$value, '#010d12');

  await cp(join(root, 'src/base/colors'), join(project, 'src/base/colors'), {
    recursive: true,
  });
  const offcanvas = 'src/components/offcanvas/offcanvas.component.yml';
  await cp(join(root, offcanvas), join(project, offcanvas));
  await writeThemeMetadata(project, themeNames, defaultTheme);
  const props = parseYaml(read(join(project, offcanvas))).props.properties;
  assert.deepEqual(props.offcanvas__theme.enum, [
    ...themeNames,
    'light',
    'dark',
    null,
  ]);
  assert.ok(
    read(join(project, 'src/base/_themes.twig')).includes(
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
  const { themes, themeRoleValues } = readJson(join(output, 'tokens.json'));
  for (const [name, theme] of Object.entries(original)) {
    for (const variation of ['light', 'dark']) {
      assert.equal(Object.keys(theme[variation]).length, 19);
      assert.match(
        report,
        new RegExp(
          `Derived ${name} ${variation} roles: highlight, highlight-text, signal, signal-text, deep, deep-highlight\\.`,
        ),
      );
      const palette = themes[name][variation];
      const dark = themes[name].dark;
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
        themeRoleValues[name][variation]['deep-highlight'],
        themeRoleValues[name].dark['layer-2'],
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
    /themes\.forge\.light\.body/,
  );
  overlay.$extensions['org.emulsify'].defaultTheme = 'unlisted';
  assert.throws(
    () => mergeBrandOverlay(source, overlay),
    /Default theme "unlisted" is not in org\.emulsify\.themes/,
  );
});

test('a Theme Builder overlay compiles renamed and added section themes into the Twig and schema names', async (t) => {
  const project = await mkdtemp(join(tmpdir(), 'emulsify-builder-overlay-'));
  t.after(() => rm(project, { recursive: true, force: true }));
  const base = readJson(join(root, 'src/base/tokens/tokens.json'));
  const settings = {
    sectionThemes: [
      { name: 'forge', source: 'cast-iron' },
      {
        name: 'grove',
        source: 'blue-plate',
        light: { body: '--pal-brand-1000' },
      },
    ],
  };
  const overlay = join(project, 'brand.tokens.json');
  await writeFile(overlay, exportBuilderOverlay(settings, base));
  const { tokens, themeNames, defaultTheme } = await readTokenSource(
    undefined,
    { overlay },
  );
  assert.deepEqual(themeNames, ['forge', 'grove']);
  assert.equal(defaultTheme, 'forge');

  const dictionary = new StyleDictionary({ tokens, platforms: { css: {} } });
  const { allTokens } = await dictionary.getPlatformTokens('css');
  assert.equal(
    allTokens.find(({ path }) => path.join('.') === 'themes.grove.light.body')
      .$value,
    base.reference.find(({ name }) => name === '--pal-brand-1000').value,
  );

  const header = 'src/components/header/header.component.yml';
  await Promise.all([
    cp(join(root, header), join(project, header)),
    cp(join(root, 'src/base/colors'), join(project, 'src/base/colors'), {
      recursive: true,
    }),
  ]);
  await writeThemeMetadata(project, themeNames, defaultTheme);
  const { header__theme: theme } = parseYaml(read(join(project, header))).props
    .properties;
  assert.deepEqual(theme.enum, ['forge', 'grove', null]);
  const twig = read(join(project, 'src/base/_themes.twig'));
  assert.ok(twig.includes('{% macro default() %}forge{% endmacro %}'));
  assert.ok(twig.includes('{% macro names() %}forge grove{% endmacro %}'));
});
