/**
 * @file Exercises skin removal against isolated copies of the kit metadata.
 */

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';

const source = resolve(import.meta.dirname, '..');
const script = 'scripts/emulsify-skin.mjs';
const index = 'src/components/components.json';
const base = 'src/base/_base-skin.scss';
const navigation = 'src/components/navigation/base/_base-skin.scss';
const cta = 'src/components/cta/_cta-skin.scss';
const accordion = 'src/components/accordion/_accordion-skin.scss';
const teaser = 'src/components/teaser/_teaser-skin.scss';
const container = 'src/layout/container/_container-skin.scss';
const shipped =
  '// emulsify-skin: Emulsify test skin\n.sample { color: red }\n';
const custom = '// Project design\n.sample { color: blue }\n';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'emulsify-skin-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const path of ['project.emulsify.json', index, script]) {
    const destination = join(root, path);
    mkdirSync(dirname(destination), { recursive: true });
    copyFileSync(join(source, path), destination);
  }
  return root;
}

function write(root, path, contents = shipped) {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, contents);
}

function run(root, args, status = 0) {
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd: root,
    encoding: 'utf8',
  });
  assert.ifError(result.error);
  assert.equal(result.status, status, result.stdout + result.stderr);
  return result.stdout + result.stderr;
}

const read = (root, path) => readFileSync(join(root, path), 'utf8');
const empty = (title) =>
  `// Skin for ${title}. Find its classes, data attributes and hooks in the Styling API on its Docs page.\n`;

test('dry-run lists all named partials and removal keeps project skins intact', (t) => {
  const root = fixture(t);
  const intro = 'src/layout/container/_container-intro-skin.scss';
  const textures = 'src/layout/container/_container-textures-skin.scss';
  for (const path of [container, intro, cta, base]) write(root, path);
  const projectSkin = `${custom}${shipped}`;
  write(root, textures, projectSkin);

  const preview = run(root, ['remove', 'container', '--dry-run']);
  assert.match(preview, /Would replace .*_container-intro-skin\.scss/);
  assert.match(preview, /Would replace .*_container-skin\.scss/);
  assert.equal(read(root, container), shipped);
  assert.equal(read(root, intro), shipped);

  run(root, ['remove', 'container']);
  assert.equal(read(root, container), empty('Container'));
  assert.equal(read(root, intro), empty('Container'));
  assert.equal(read(root, textures), projectSkin);
  assert.equal(read(root, cta), shipped);
  assert.equal(read(root, base), shipped);
});

test('without names removes the four pilot skins, Base, fonts and textures once', (t) => {
  const root = fixture(t);
  const skins = [
    [cta, 'Call to Action'],
    [accordion, 'Accordion'],
    [teaser, 'Teaser'],
    [container, 'Container'],
    [base, 'Base'],
  ];
  for (const [path] of skins) write(root, path);
  write(root, 'assets/fonts/font.woff2', 'font');
  write(root, 'assets/textures/tile.png', 'texture');
  write(root, 'assets/icons/icon.svg', 'icon');

  const preview = run(root, ['remove', '--dry-run']);
  assert.match(preview, /Would remove .*fonts/);
  assert.match(preview, /Would remove .*textures/);
  assert.ok(existsSync(join(root, 'assets/fonts')));

  run(root, ['remove']);
  for (const [path, title] of skins)
    assert.equal(read(root, path), empty(title));
  for (const path of ['assets/fonts', 'assets/textures']) {
    assert.ok(!existsSync(join(root, path)));
  }
  assert.equal(read(root, 'assets/icons/icon.svg'), 'icon');

  write(root, cta, custom);
  assert.match(run(root, ['remove']), /No Emulsify skins or design assets/);
  assert.equal(read(root, cta), custom);
});

test('named base is Navigation Base and --global changes Base only', (t) => {
  const root = fixture(t);
  for (const path of [base, navigation, cta, 'assets/fonts/font.woff2']) {
    write(root, path);
  }
  run(root, ['remove', 'base']);
  assert.equal(read(root, navigation), empty('Base Navigation'));
  assert.equal(read(root, base), shipped);

  rmSync(join(root, index));
  run(root, ['remove', '--global']);
  assert.equal(read(root, base), empty('Base'));
  assert.equal(read(root, cta), shipped);
  assert.equal(read(root, 'assets/fonts/font.woff2'), shipped);
});

test('configured structure roots are used for an installed theme', (t) => {
  const root = fixture(t);
  const project = JSON.parse(read(root, 'project.emulsify.json'));
  project.variant.structureImplementations = [
    { name: 'components', directory: './theme/widgets' },
    { name: 'layout', directory: './theme/regions' },
    { name: 'base', directory: './theme/foundation' },
    { name: 'assets', directory: './theme/media' },
  ];
  write(root, 'project.emulsify.json', JSON.stringify(project));
  mkdirSync(join(root, 'theme/widgets'), { recursive: true });
  renameSync(join(root, index), join(root, 'theme/widgets/components.json'));
  write(root, 'theme/widgets/cta/_cta-skin.scss');
  write(root, 'theme/regions/container/_container-skin.scss');
  write(root, 'theme/foundation/_base-skin.scss');
  write(root, 'theme/media/textures/texture.svg', 'texture');
  write(root, 'assets/textures/texture.svg', 'other texture');

  run(root, ['remove']);
  assert.equal(
    read(root, 'theme/widgets/cta/_cta-skin.scss'),
    empty('Call to Action'),
  );
  assert.equal(
    read(root, 'theme/regions/container/_container-skin.scss'),
    empty('Container'),
  );
  assert.equal(read(root, 'theme/foundation/_base-skin.scss'), empty('Base'));
  assert.ok(!existsSync(join(root, 'theme/media/textures')));
  assert.equal(read(root, 'assets/textures/texture.svg'), 'other texture');
});

test('parent components leave the skins of separately indexed children intact', (t) => {
  const root = fixture(t);
  const forms = 'src/components/forms/_forms-skin.scss';
  const radio = 'src/components/forms/radio/_radio-skin.scss';
  const input = 'src/components/forms/form-input/_form-input-skin.scss';
  for (const path of [forms, radio, input]) write(root, path);
  run(root, ['remove', 'forms']);
  assert.equal(read(root, forms), empty('Forms'));
  assert.equal(read(root, radio), empty('Forms'));
  assert.equal(read(root, input), shipped);
});

test('rejects unknown names, escaping asset roots and linked files before writing', (t) => {
  const root = fixture(t);
  write(root, cta);
  assert.match(
    run(root, ['remove', 'cta', 'unknown'], 1),
    /Unknown component or layout: unknown/,
  );
  assert.equal(read(root, cta), shipped);

  write(root, 'linked-skin.scss');
  symlinkSync(
    join(root, 'linked-skin.scss'),
    join(root, dirname(cta), '_link-skin.scss'),
  );
  assert.match(run(root, ['remove', 'cta'], 1), /unexpected path/);
  assert.equal(read(root, 'linked-skin.scss'), shipped);
  assert.equal(read(root, cta), shipped);
  rmSync(join(root, dirname(cta), '_link-skin.scss'));

  const project = JSON.parse(read(root, 'project.emulsify.json'));
  project.variant.structureImplementations.push({
    name: 'assets',
    directory: '../assets',
  });
  write(root, 'project.emulsify.json', JSON.stringify(project));
  assert.match(run(root, ['remove'], 1), /Path "\.\.\/assets" leaves/);
  assert.equal(read(root, cta), shipped);
});
