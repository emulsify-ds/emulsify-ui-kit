/**
 * @file Verifies the installed colorway commands and real token builds in isolated copies.
 */

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { createSkinImporter } from '@emulsify/core/skins';
import * as sass from 'sass';
import { load as parseYaml } from 'js-yaml';

const source = join(import.meta.dirname, '..');
const script = 'scripts/emulsify-colorway.mjs';
const base = 'src/base';
const palette = 'src/colorways/palette.tokens.json';
const order = 'src/colorways/colorways.json';
const schema = 'src/components/banner/banner.component.yml';
const tokenFile = (name) => `src/colorways/${name}.tokens.json`;
const twig = `${base}/_colorways.twig`;
const read = (root, path) => readFileSync(join(root, path), 'utf8');
const json = (root, path) => JSON.parse(read(root, path));
const exists = (root, path) => existsSync(join(root, path));

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'emulsify-colorway-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const path of [
    'package.json',
    script,
    base,
    'src/colorways',
    'src/tokens',
    'src/util',
    schema,
    'src/layout/container',
  ]) {
    const output = join(root, path);
    mkdirSync(dirname(output), { recursive: true });
    cpSync(join(source, path), output, { recursive: true });
  }
  symlinkSync(join(source, 'node_modules'), join(root, 'node_modules'));
  return root;
}

function run(root, args, { expected = 0, file = script } = {}) {
  const result = spawnSync(process.execPath, [file, ...args], {
    cwd: root,
    encoding: 'utf8',
  });
  assert.ifError(result.error);
  const output = result.stdout + result.stderr;
  assert.equal(result.status, expected, output);
  return output;
}

function names(root, expected, defaultColorway) {
  const { colorways, defaultColorway: generatedDefault } = json(
    root,
    `${base}/tokens/tokens.json`,
  );
  assert.deepEqual(Object.keys(colorways), expected);
  assert.equal(generatedDefault, defaultColorway);
  assert.match(
    read(root, twig),
    new RegExp(`{% macro default\\(\\) %}${defaultColorway}{% endmacro %}`),
  );
  for (const [path, prop] of [
    [schema, 'banner__colorway'],
    ['src/layout/container/container.yml', 'container__colorway'],
  ]) {
    const { properties } = parseYaml(read(root, path)).props;
    assert.deepEqual(properties[prop].enum, [...expected, null]);
    assert.deepEqual(properties[prop + '__variation'].enum, [
      'light',
      'dark',
      null,
    ]);
  }
}

function checkCss(root, expected) {
  const { colorways, defaultColorway } = json(
    root,
    'src/base/tokens/tokens.json',
  );
  for (const layers of [true, false]) {
    const { css } = sass.compileString(
      `@use 'base/config' with ($layers: ${layers}); @use 'base/base';`,
      {
        loadPaths: [join(root, 'src')],
        importers: [createSkinImporter({ projectDir: root, skin: 'none' })],
      },
    );
    if (!layers) assert.doesNotMatch(css, /@layer /u);
    assert.match(css, /--clr-scheme: light dark;/u);
    if (!expected.length)
      assert.doesNotMatch(css, /--pal-|@layer emulsify\.colorways \{/u);
    const scopes = [
      ...css.matchAll(
        /\[data-component-colorway~=["']?([a-z0-9-]+)["']?\]\[data-component-colorway~=["']?(light|dark)["']?\]/gu,
      ),
    ];
    assert.equal(scopes.length, expected.length * 2);
    for (const name of expected) {
      for (const variation of ['light', 'dark']) {
        assert.ok(
          scopes.some(([, slug, mode]) => slug === name && mode === variation),
        );
        assert.ok(colorways[name][variation].body);
      }
    }
    if (defaultColorway) {
      assert.equal(scopes[0][1], defaultColorway);
      assert.ok(css.indexOf('--clr-scheme: light dark;') < scopes[0].index);
    }
  }
}

test('ships the four ordered colorways and derives their labels from the installed names', (t) => {
  const root = fixture(t);
  run(root, [], { file: 'src/tokens/build-tokens.mjs' });
  const shipped = ['cast-iron', 'sea-salt', 'blue-plate', 'pilot-light'];
  names(root, shipped, 'cast-iron');
  const { colorways } = json(root, 'src/base/tokens/tokens.json');
  assert.deepEqual(
    Object.values(colorways).map(({ label }) => label),
    ['Cast Iron', 'Sea Salt', 'Blue Plate', 'Pilot Light'],
  );
  checkCss(root, shipped);
});

function roles(colorway) {
  const result = {};
  for (const [mode, tokens] of Object.entries(colorway)) {
    result[mode] = Object.fromEntries(
      Object.entries(tokens).map(([name, token]) => [name, token.$value]),
    );
  }
  return result;
}

test('the installed commands preview and rebuild a subset of colorways', (t) => {
  const root = fixture(t);
  const originalPalette = read(root, palette);
  const originalOrder = read(root, order);
  const originalTwig = read(root, twig);

  assert.match(
    run(root, ['remove', 'cast-iron', '--dry-run']),
    /Would remove src\/colorways\/cast-iron\.tokens\.json/,
  );
  assert.ok(exists(root, tokenFile('cast-iron')));
  assert.equal(read(root, twig), originalTwig);

  run(root, ['remove', 'cast-iron', 'blue-plate']);
  names(root, ['sea-salt', 'pilot-light'], 'sea-salt');
  checkCss(root, ['sea-salt', 'pilot-light']);
  assert.ok(!exists(root, tokenFile('cast-iron')));
  assert.ok(!exists(root, tokenFile('blue-plate')));
  assert.equal(read(root, palette), originalPalette);
  assert.equal(read(root, order), originalOrder);

  assert.match(
    run(root, ['new', 'juniper', '--from', 'pilot-light', '--dry-run']),
    /Would create src\/colorways\/juniper\.tokens\.json/,
  );
  assert.ok(!exists(root, tokenFile('juniper')));
  run(root, ['new', 'juniper', '--from', 'pilot-light']);
  assert.deepEqual(
    roles(json(root, tokenFile('juniper'))),
    roles(json(root, tokenFile('pilot-light'))),
  );
  run(root, ['new', 'cypress']);
  assert.deepEqual(
    roles(json(root, tokenFile('cypress'))),
    roles(json(root, tokenFile('sea-salt'))),
  );
  names(root, ['sea-salt', 'pilot-light', 'cypress', 'juniper'], 'sea-salt');
  checkCss(root, ['sea-salt', 'pilot-light', 'cypress', 'juniper']);
  assert.equal(
    json(root, 'src/base/tokens/tokens.json').colorways.juniper.label,
    'Juniper',
  );
});

test('removing every colorway and creating the first one generates an accessible starter palette', (t) => {
  const root = fixture(t);
  assert.match(
    run(root, ['remove', '--dry-run']),
    /Would remove src\/colorways\/palette\.tokens\.json/,
  );
  assert.ok(exists(root, palette));

  run(root, ['remove']);
  assert.ok(!exists(root, palette));
  names(root, [], '');
  checkCss(root, []);
  assert.match(run(root, ['remove']), /No colorways or palette to remove/);

  assert.match(
    run(root, ['new', 'spruce', '--dry-run']),
    /Would create src\/colorways\/palette\.tokens\.json/,
  );
  assert.ok(!exists(root, palette));
  run(root, ['new', 'spruce']);
  const { brand, accent, neutral, support } = json(root, palette).palette;
  assert.equal(brand['700'].$value, '#007fb6');
  assert.equal(accent['600'].$value, '#ffa705');
  assert.equal(neutral['550'].$value, '#3e525b');
  assert.equal(support['600'].$value, '#ae259e');
  names(root, ['spruce'], 'spruce');
  assert.match(
    run(root, [], { file: 'src/tokens/check-tokens.mjs' }),
    /All 86 token contrast checks passed/,
  );
});

test('the commands validate all targets before editing the copied sources', (t) => {
  const root = fixture(t);
  for (const [args, error] of [
    [['new', '../juniper'], /Invalid colorway slug/],
    [['new', 'palette'], /Invalid colorway slug/],
    [['new', 'cast-iron'], /already exists/],
    [['new', 'juniper', '--from', 'missing'], /Unknown colorway: missing/],
    [['remove', 'cast-iron', 'missing'], /Unknown colorway: missing/],
  ]) {
    assert.match(run(root, args, { expected: 1 }), error);
  }
  assert.ok(exists(root, tokenFile('cast-iron')));

  const other = join(root, 'src', 'outside-colorway.json');
  const original = read(root, tokenFile('cast-iron'));
  writeFileSync(other, original);
  symlinkSync(other, join(root, tokenFile('linked')));
  assert.match(
    run(root, ['remove', 'cast-iron', 'linked'], { expected: 1 }),
    /unexpected path|linked/,
  );
  assert.equal(read(root, 'src/outside-colorway.json'), original);
  assert.equal(read(root, tokenFile('cast-iron')), original);
});

test('a failed token build restores the removed source and generated names', (t) => {
  const root = fixture(t);
  const original = read(root, tokenFile('cast-iron'));
  const overlay = {
    $extensions: {
      'org.emulsify': {
        colorways: ['cast-iron'],
        defaultColorway: 'cast-iron',
      },
    },
  };
  writeFileSync(
    join(root, 'src/tokens/brand.tokens.json'),
    JSON.stringify(overlay),
  );
  run(root, [], { file: 'src/tokens/build-tokens.mjs' });
  assert.match(
    run(root, ['remove', 'cast-iron'], { expected: 1 }),
    /Colorway "cast-iron" has no token definitions/,
  );
  assert.equal(read(root, tokenFile('cast-iron')), original);
  names(root, ['cast-iron'], 'cast-iron');
});
