/**
 * @file Verifies the installed theme commands and real token builds in isolated copies.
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
import { load as parseYaml } from 'js-yaml';

const source = join(import.meta.dirname, '..');
const script = 'scripts/emulsify-theme.mjs';
const base = 'src/base';
const palette = 'src/themes/palette.tokens.json';
const order = 'src/themes/themes.json';
const schema = 'src/components/header/header.component.yml';
const tokenFile = (name) => `src/themes/${name}.tokens.json`;
const twig = `${base}/_themes.twig`;
const read = (root, path) => readFileSync(join(root, path), 'utf8');
const json = (root, path) => JSON.parse(read(root, path));
const exists = (root, path) => existsSync(join(root, path));

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'emulsify-theme-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const path of [
    'package.json',
    script,
    base,
    'src/themes',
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

function names(root, expected, defaultTheme) {
  const { themes, defaultTheme: generatedDefault } = json(
    root,
    `${base}/tokens/tokens.json`,
  );
  assert.deepEqual(Object.keys(themes), expected);
  assert.equal(generatedDefault, defaultTheme);
  assert.match(
    read(root, twig),
    new RegExp(`{% macro default\\(\\) %}${defaultTheme}{% endmacro %}`),
  );
  const header = parseYaml(read(root, schema));
  assert.deepEqual(header.props.properties.header__theme.enum, [
    ...expected,
    null,
  ]);
}

function roles(theme) {
  const result = {};
  for (const [mode, tokens] of Object.entries(theme)) {
    result[mode] = Object.fromEntries(
      Object.entries(tokens).map(([name, token]) => [name, token.$value]),
    );
  }
  return result;
}

test('the installed commands preview and rebuild a subset of themes', (t) => {
  const root = fixture(t);
  const originalPalette = read(root, palette);
  const originalOrder = read(root, order);
  const originalTwig = read(root, twig);

  assert.match(
    run(root, ['remove', 'cast-iron', '--dry-run']),
    /Would remove src\/themes\/cast-iron\.tokens\.json/,
  );
  assert.ok(exists(root, tokenFile('cast-iron')));
  assert.equal(read(root, twig), originalTwig);

  run(root, ['remove', 'cast-iron', 'blue-plate']);
  names(root, ['sea-salt', 'pilot-light'], 'sea-salt');
  assert.ok(!exists(root, tokenFile('cast-iron')));
  assert.ok(!exists(root, tokenFile('blue-plate')));
  assert.equal(read(root, palette), originalPalette);
  assert.equal(read(root, order), originalOrder);

  assert.match(
    run(root, ['new', 'juniper', '--from', 'pilot-light', '--dry-run']),
    /Would create src\/themes\/juniper\.tokens\.json/,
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
});

test('removing every theme and creating the first one generates an accessible starter palette', (t) => {
  const root = fixture(t);
  assert.match(
    run(root, ['remove', '--dry-run']),
    /Would remove src\/themes\/palette\.tokens\.json/,
  );
  assert.ok(exists(root, palette));

  run(root, ['remove']);
  assert.ok(!exists(root, palette));
  names(root, [], '');
  assert.match(run(root, ['remove']), /No themes or palette to remove/);

  assert.match(
    run(root, ['new', 'spruce', '--dry-run']),
    /Would create src\/themes\/palette\.tokens\.json/,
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
    [['new', '../juniper'], /Invalid theme slug/],
    [['new', 'palette'], /Invalid theme slug/],
    [['new', 'cast-iron'], /already exists/],
    [['new', 'juniper', '--from', 'missing'], /Unknown theme: missing/],
    [['remove', 'cast-iron', 'missing'], /Unknown theme: missing/],
  ]) {
    assert.match(run(root, args, { expected: 1 }), error);
  }
  assert.ok(exists(root, tokenFile('cast-iron')));

  const other = join(root, 'src', 'outside-theme.json');
  const original = read(root, tokenFile('cast-iron'));
  writeFileSync(other, original);
  symlinkSync(other, join(root, tokenFile('linked')));
  assert.match(
    run(root, ['remove', 'cast-iron', 'linked'], { expected: 1 }),
    /unexpected path|linked/,
  );
  assert.equal(read(root, 'src/outside-theme.json'), original);
  assert.equal(read(root, tokenFile('cast-iron')), original);
});

test('a failed token build restores the removed source and generated names', (t) => {
  const root = fixture(t);
  const original = read(root, tokenFile('cast-iron'));
  const overlay = {
    $extensions: {
      'org.emulsify': {
        themes: ['cast-iron'],
        defaultTheme: 'cast-iron',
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
    /Theme "cast-iron" has no token definitions/,
  );
  assert.equal(read(root, tokenFile('cast-iron')), original);
  names(root, ['cast-iron'], 'cast-iron');
});
