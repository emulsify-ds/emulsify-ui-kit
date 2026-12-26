/**
 * @file Verifies Colorway Builder CSS and DTCG exports against the token build.
 */

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import {
  exportBuilderCss,
  exportBuilderOverlay,
  importBuilderColorway,
} from '../src/util/storybook-colorway-file.js';
import { parseThemeFile, resolveThemeFile } from '../src/util/theme-file.js';

const root = resolve(import.meta.dirname, '..');
const read = (path) => readFileSync(path, 'utf8');
const readJson = (path) => JSON.parse(read(path));
const builtCss = (directory) =>
  ['_custom-properties.scss', '_colorway-properties.scss']
    .map((file) => read(join(directory, file)))
    .join('');
const baseCss = builtCss(join(root, 'src/base/tokens'));
const baseTokens = readJson(join(root, 'src/base/tokens/tokens.json'));
const { version } = readJson(
  join(root, 'src/components/components.summary.json'),
);
const run = (script, ...args) =>
  execFileSync(
    process.execPath,
    [join(root, 'src/tokens', script + '-tokens.mjs'), ...args],
    { cwd: root, encoding: 'utf8' },
  );

async function buildOverlay(t, settings) {
  const output = await mkdtemp(join(tmpdir(), 'emulsify-colorway-builder-'));
  t.after(() => rm(output, { recursive: true, force: true }));
  const file = join(output, 'brand.tokens.json');
  const overlay = exportBuilderOverlay(settings, baseTokens);
  assert.equal(
    exportBuilderOverlay(
      importBuilderColorway(overlay, baseTokens),
      baseTokens,
    ),
    overlay,
  );
  await writeFile(file, overlay);
  assert.match(
    run('check', '--overlay', file),
    /token contrast checks passed/u,
  );
  run('build', '--overlay', file, '--out', output);
  return { output, tokens: readJson(join(output, 'tokens.json')) };
}

async function compareExports(t, settings) {
  const { output, tokens } = await buildOverlay(t, settings);
  const file = join(output, 'colorway.css');
  const css = exportBuilderCss(settings, baseTokens, version);
  assert.equal(
    exportBuilderCss(
      importBuilderColorway(css, baseTokens),
      baseTokens,
      version,
    ),
    css,
  );
  await writeFile(file, css);
  assert.match(run('check', '--theme', file), /token contrast checks passed/u);
  const changes = parseThemeFile(css, baseTokens);
  const effective = resolveThemeFile(baseCss, baseTokens, changes);
  assert.deepEqual(effective, resolveThemeFile(builtCss(output), tokens));
  return { changes, effective };
}

for (const name of ['custom', 'alternate']) {
  test(`${name} test palette round-trips through both exports and passes contrast`, async (t) => {
    const fixture = read(
      join(import.meta.dirname, 'fixtures/palettes', name + '.css'),
    );
    const { root: overrides } = parseThemeFile(fixture, baseTokens);
    const { changes } = await compareExports(t, { name, overrides });
    assert.deepEqual(changes.themes, {});
    assert.deepEqual(changes.root, overrides);
    const ramps = baseTokens.reference
      .map(({ name }) => name)
      .filter((name) =>
        /^--pal-(brand|accent|neutral|support)-\d+$/u.test(name),
      );
    assert.deepEqual(Object.keys(changes.root).sort(), ramps.sort());
  });
}

test('remapping one light role updates its inverse and leaves every sibling unchanged', async (t) => {
  const colorways = Object.keys(baseTokens.colorways).map((name) => ({
    name,
    source: name,
    ...(name === 'sea-salt' && { light: { link: '--pal-brand-900' } }),
  }));
  const { changes, effective } = await compareExports(t, { colorways });
  assert.deepEqual(changes.root, {});
  assert.deepEqual(changes.themes, {
    'sea-salt': {
      light: { '--clr-link': 'var(--pal-brand-900)' },
      dark: { '--clr-inverse-link': 'var(--pal-brand-900)' },
    },
  });
  const expected = resolveThemeFile(baseCss, baseTokens);
  const seaSalt = expected.themes['sea-salt'];
  seaSalt.light['--clr-link'] = expected.root['--pal-brand-900'];
  seaSalt.dark['--clr-inverse-link'] = expected.root['--pal-brand-900'];
  assert.deepEqual(effective, expected);
});

test('a copied draft becomes a selectable mapping only after rebuilding the overlay', async (t) => {
  const settings = {
    colorways: [
      { name: 'sea-salt', source: 'sea-salt' },
      {
        name: 'night-sky',
        source: 'sea-salt',
        dark: { link: '--pal-brand-175' },
      },
    ],
  };
  assert.throws(
    () => exportBuilderCss(settings, baseTokens, version),
    /overlay/u,
  );
  assert.doesNotMatch(
    exportBuilderCss(settings, baseTokens, version, { preview: true }),
    /night-sky/u,
  );
  const { output, tokens } = await buildOverlay(t, settings);
  assert.deepEqual(Object.keys(tokens.colorways), ['sea-salt', 'night-sky']);
  assert.equal(tokens.defaultColorway, 'sea-salt');
  assert.equal(tokens.colorways['night-sky'].label, 'Night Sky');
  assert.deepEqual(
    tokens.colorwayRoleValues['sea-salt'],
    baseTokens.colorwayRoleValues['sea-salt'],
  );
  assert.equal(
    tokens.colorwayRoleValues['night-sky'].dark.link,
    'var(--pal-brand-175)',
  );
  const resolved = resolveThemeFile(builtCss(output), tokens);
  assert.equal(
    resolved.themes['night-sky'].light['--clr-inverse-link'],
    resolved.root['--pal-brand-175'],
  );
  const css = exportBuilderCss(
    {
      colorways: [
        { name: 'sea-salt', source: 'sea-salt' },
        {
          name: 'night-sky',
          source: 'night-sky',
          dark: { link: '--pal-brand-200' },
        },
      ],
    },
    tokens,
    version,
  );
  const edited = resolveThemeFile(
    builtCss(output),
    tokens,
    parseThemeFile(css, tokens),
  );
  assert.equal(
    edited.themes['night-sky'].dark['--clr-link'],
    resolved.root['--pal-brand-200'],
  );
  assert.deepEqual(edited.themes['sea-salt'], resolved.themes['sea-salt']);
});
