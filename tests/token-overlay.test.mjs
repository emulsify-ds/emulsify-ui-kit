/**
 * @file Verifies the project token overlay with the installed token loader.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { copyFile, cp, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { load as parseYaml } from 'js-yaml';
import StyleDictionary from 'style-dictionary';
import { mergeBrandOverlay } from '../src/tokens/brand-overlay.mjs';
import { readTokenSource } from '../src/tokens/read-token-source.mjs';
import { writeThemeMetadata } from '../src/tokens/theme-metadata.mjs';

const root = resolve(import.meta.dirname, '..');
const read = (path) => readFileSync(path, 'utf8');
const readJson = (path) => JSON.parse(read(path));

test('a brand overlay can rename, add and remove themes and change their palette', async (t) => {
  const project = await mkdtemp(join(tmpdir(), 'emulsify-brand-'));
  t.after(() => rm(project, { recursive: true, force: true }));
  const sourceDir = join(project, 'src/tokens');
  await cp(join(root, 'src/tokens'), sourceDir, { recursive: true });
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
