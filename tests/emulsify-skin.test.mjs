/**
 * @file Exercises skin package commands in isolated copies of the kit metadata.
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
import { basename, dirname, join, resolve } from 'node:path';
import { test } from 'node:test';

const source = resolve(import.meta.dirname, '..');
const script = 'scripts/emulsify-skin.mjs';
const projectFile = 'project.emulsify.json';
const index = 'src/components/components.json';
const settings = 'src/skins/skins.json';
const classic = 'src/skins/classic';
const demo = 'src/skins/demo';
const base = 'base/_base-skin.scss';
const navigation = 'components/navigation/base/_base-skin.scss';
const cta = 'components/cta/_cta-skin.scss';
const container = 'layout/container/_container-skin.scss';
const intro = 'layout/container/_container-intro-skin.scss';
const forms = 'components/forms/_forms-skin.scss';
const radio = 'components/forms/radio/_radio-skin.scss';
const input = 'components/forms/form-input/_form-input-skin.scss';
const colors = '.sample { color: var(--clr-body); }\n';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'emulsify-skin-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const path of [projectFile, index, script]) {
    const destination = join(root, path);
    mkdirSync(dirname(destination), { recursive: true });
    copyFileSync(join(source, path), destination);
  }
  writeJson(root, settings, { default: 'classic' });
  writeJson(root, join(classic, 'skin.json'), {
    name: 'classic',
    label: 'Classic',
    description: 'Original design.',
    assets: ['assets/fonts/inter', 'assets/textures'],
    hooks: [],
  });
  write(root, 'assets/fonts/inter/font.woff2', 'font');
  write(root, 'assets/textures/tile.png', 'texture');
  for (const path of [
    base,
    navigation,
    cta,
    container,
    intro,
    forms,
    radio,
    input,
  ]) {
    const slot = join(dirname(path), basename(path).slice(1, -5));
    write(
      root,
      join('src', path),
      `// The active skin styles this component.\n@forward 'emulsify-skin:${slot}';\n`,
    );
    write(
      root,
      join(classic, path),
      `// Classic skin for ${basename(path)}.\n${colors}`,
    );
  }
  return root;
}

function write(root, path, contents) {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, contents);
}

const writeJson = (root, path, data) =>
  write(root, path, JSON.stringify(data, null, 2) + '\n');

function run(root, args, { status = 0, skin = '' } = {}) {
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd: root,
    env: { ...process.env, EMULSIFY_SKIN: skin },
    encoding: 'utf8',
  });
  assert.ifError(result.error);
  assert.equal(result.status, status, result.stdout + result.stderr);
  return result.stdout + result.stderr;
}

const exists = (root, path) => existsSync(join(root, path));
const read = (root, path) => readFileSync(join(root, path), 'utf8');
const readJson = (root, path) => JSON.parse(read(root, path));

test('lists skins, inheritance and the source that chose the active one', (t) => {
  const root = fixture(t);
  assert.match(run(root, ['list']), /Active skin: classic \(skins\.json\)/);
  const preview = run(root, [
    'new',
    'demo',
    '--extends',
    'classic',
    '--label',
    'Demo',
    '--dry-run',
  ]);
  assert.match(preview, /Would create src\/skins\/demo/);
  assert.ok(!exists(root, demo));
  run(root, ['new', 'demo', '--extends', 'classic', '--label', 'Demo']);
  assert.deepEqual(readJson(root, join(demo, 'skin.json')), {
    name: 'demo',
    label: 'Demo',
    extends: 'classic',
    assets: [],
    hooks: [],
  });
  assert.ok(!exists(root, join(demo, cta)));
  assert.match(run(root, ['list']), /demo \(Demo\) extends classic/);
  assert.match(
    run(root, ['list'], { skin: 'demo' }),
    /Active skin: demo \(EMULSIFY_SKIN\)/,
  );

  const project = readJson(root, projectFile);
  project.system.skin = 'none';
  writeJson(root, projectFile, project);
  assert.match(run(root, ['list']), /Active skin: none \(system\.skin\)/);

  delete project.system.skin;
  writeJson(root, projectFile, project);
  rmSync(join(root, settings));
  assert.match(run(root, ['list']), /Active skin: none \(no default skin\)/);
  run(root, ['remove', 'demo']);
  assert.match(
    run(root, ['list']),
    /Active skin: classic \(only installed skin\)/,
  );
});

test('copy keeps modules, skin libraries, asset declarations and inheritance', (t) => {
  const root = fixture(t);
  write(
    root,
    join(classic, cta),
    '// Classic styles Call to Action.\n' + colors,
  );
  write(
    root,
    join(classic, intro),
    '// Add the skin styles for the introduction here.\n',
  );
  write(root, join(classic, 'lib/_helper.scss'), '$token: 1;\n');
  write(root, join(classic, 'base/_fonts.scss'), '.fonts {}\n');
  run(root, ['new', 'demo', '--copy', 'classic', '--label', 'Demo']);
  assert.deepEqual(readJson(root, join(demo, 'skin.json')), {
    ...readJson(root, join(classic, 'skin.json')),
    name: 'demo',
    label: 'Demo',
  });
  assert.equal(
    read(root, join(demo, cta)),
    '// Demo skin for Call to Action.\n' + colors,
  );
  assert.equal(
    read(root, join(demo, intro)),
    '// Demo skin for the introduction.\n',
  );
  assert.equal(read(root, join(demo, 'lib/_helper.scss')), '$token: 1;\n');
  assert.equal(read(root, join(demo, 'base/_fonts.scss')), '.fonts {}\n');

  run(root, ['new', 'child', '--extends', 'classic']);
  run(root, ['new', 'clone', '--copy', 'child']);
  assert.equal(readJson(root, 'src/skins/clone/skin.json').extends, 'classic');
  assert.match(run(root, ['new', 'demo'], { status: 1 }), /already exists/);
  assert.match(run(root, ['new', 'none'], { status: 1 }), /Invalid skin name/);
  assert.match(
    run(root, ['new', 'missing-parent', '--extends', 'lost'], { status: 1 }),
    /Unknown skin "lost"/,
  );
  assert.match(
    run(root, ['new', 'mixed', '--extends', 'classic', '--copy', 'classic'], {
      status: 1,
    }),
    /Usage:/,
  );
  assert.match(
    run(root, ['new', 'newline', '--label', 'New\nLine'], { status: 1 }),
    /single-line/,
  );
});

test('selects a default, respects the environment and writes project skin only when present', (t) => {
  const root = fixture(t);
  assert.match(
    run(root, ['use', 'none', '--dry-run']),
    /Would update src\/skins\/skins\.json/,
  );
  assert.equal(readJson(root, settings).default, 'classic');
  assert.match(
    run(root, ['use', 'none'], { skin: 'classic' }),
    /EMULSIFY_SKIN still selects classic/,
  );
  assert.equal(readJson(root, settings).default, 'none');
  const project = readJson(root, projectFile);
  assert.ok(!Object.hasOwn(project.system, 'skin'));

  project.system.skin = 'none';
  writeJson(root, projectFile, project);
  assert.match(
    run(root, ['use', 'classic']),
    /Restart the development build and Storybook/,
  );
  assert.equal(readJson(root, projectFile).system.skin, 'classic');
  assert.equal(readJson(root, settings).default, 'none');
  assert.match(run(root, ['use', 'unknown'], { status: 1 }), /Unknown skin/);
});

test('overrides inherited modules and supports clearing an active or named skin', (t) => {
  const root = fixture(t);
  run(root, ['new', 'parent', '--extends', 'classic']);
  run(root, ['new', 'demo', '--extends', 'parent', '--label', 'Demo']);
  assert.match(
    run(root, ['override', 'container', '--skin', 'demo', '--dry-run']),
    /Would create .*_container-intro-skin\.scss/,
  );
  assert.ok(!exists(root, join(demo, intro)));
  run(root, ['use', 'demo']);
  run(root, ['override', 'cta', 'container']);
  for (const path of [cta, container, intro]) {
    assert.match(read(root, join(demo, path)), /\/\/ Demo skin for/);
    assert.ok(read(root, join(demo, path)).endsWith(colors));
  }
  const custom = '// Existing project design.\n.sample { color: orange; }\n';
  write(root, join(demo, cta), custom);
  assert.match(run(root, ['override', 'cta']), /No changes needed/);
  assert.equal(read(root, join(demo, cta)), custom);
  assert.match(
    run(root, ['clear', 'cta', '--dry-run']),
    /Would update .*_cta-skin\.scss/,
  );
  assert.equal(read(root, join(demo, cta)), custom);
  run(root, ['clear', 'cta']);
  assert.equal(
    read(root, join(demo, cta)),
    '// Demo skin for Call to Action. This slot emits no styles.\n',
  );
  assert.ok(read(root, join(classic, cta)).endsWith(colors));

  run(root, ['clear', 'base']);
  assert.ok(exists(root, join(demo, navigation)));
  assert.ok(!exists(root, join(demo, base)));
  run(root, ['clear', '--base']);
  assert.equal(
    read(root, join(demo, base)),
    '// Demo skin for Base. This slot emits no styles.\n',
  );

  run(root, ['override', 'forms']);
  assert.ok(exists(root, join(demo, forms)));
  assert.ok(exists(root, join(demo, radio)));
  assert.ok(!exists(root, join(demo, input)));
  assert.match(
    run(root, ['override', 'form-input', 'unknown'], { status: 1 }),
    /Unknown component or layout/,
  );
  assert.ok(!exists(root, join(demo, input)));
  run(root, ['use', 'none']);
  assert.match(
    run(root, ['clear', 'cta'], { status: 1 }),
    /Choose an installed skin/,
  );
  run(root, ['clear', 'form-input', '--skin', 'demo']);
  assert.ok(exists(root, join(demo, input)));
});

test('an override keeps a relative package-local Sass helper available', (t) => {
  const root = fixture(t);
  write(
    root,
    join(classic, base),
    "// Classic skin for Base.\n@use 'sass:meta';\n@include meta.load-css('./fonts');\n",
  );
  write(root, join(classic, 'base/_fonts.scss'), '.fonts {}\n');
  run(root, ['new', 'demo', '--extends', 'classic']);
  run(root, ['override', '--base', '--skin', 'demo']);
  assert.match(
    read(root, join(demo, base)),
    /load-css\('\.\.\/\.\.\/classic\/base\/fonts'\)/,
  );
  assert.ok(!exists(root, join(demo, 'base/_fonts.scss')));
});

test('uses configured component, layout and Base roots', (t) => {
  const root = fixture(t);
  const project = readJson(root, projectFile);
  project.variant.structureImplementations = [
    { name: 'components', directory: 'src/widgets' },
    { name: 'layout', directory: 'src/regions' },
    { name: 'base', directory: 'src/foundation' },
  ];
  writeJson(root, projectFile, project);
  renameSync(join(root, 'src/components'), join(root, 'src/widgets'));
  renameSync(join(root, 'src/layout'), join(root, 'src/regions'));
  renameSync(join(root, 'src/base'), join(root, 'src/foundation'));
  run(root, ['new', 'demo', '--extends', 'classic']);
  run(root, ['override', '--base', 'cta', 'container', '--skin', 'demo']);
  for (const path of [base, cta, container, intro])
    assert.ok(exists(root, join(demo, path)));
  assert.match(run(root, ['check']), /Checked 2 skin package/);
});

test('removal protects active skins, parents, and shared asset folders', (t) => {
  const root = fixture(t);
  run(root, ['new', 'demo', '--extends', 'classic']);
  assert.match(
    run(root, ['remove', 'classic'], { status: 1 }),
    /active or configured skin/,
  );
  run(root, ['use', 'none']);
  assert.match(
    run(root, ['remove', 'classic'], { status: 1 }),
    /extended by demo/,
  );
  assert.match(
    run(root, ['remove', 'cta'], { status: 1 }),
    /skin:clear.*skin:use none/,
  );
  assert.match(
    run(root, ['remove'], { status: 1 }),
    /skin:clear.*skin:use none/,
  );
  assert.match(
    run(root, ['remove', '--global'], { status: 1 }),
    /skin:clear.*skin:use none/,
  );

  const data = readJson(root, join(demo, 'skin.json'));
  data.assets = ['assets/fonts', 'assets/demo'];
  writeJson(root, join(demo, 'skin.json'), data);
  write(root, 'assets/demo/logo.svg', 'demo');
  const preview = run(root, ['remove', 'demo', '--dry-run']);
  assert.match(preview, /Would remove assets\/demo/);
  assert.match(preview, /Would remove src\/skins\/demo/);
  assert.ok(exists(root, demo));
  assert.ok(exists(root, 'assets/demo/logo.svg'));
  run(root, ['remove', 'demo']);
  assert.ok(!exists(root, demo));
  assert.ok(!exists(root, 'assets/demo'));
  assert.ok(exists(root, 'assets/fonts/inter/font.woff2'));
  run(root, ['remove', 'classic']);
  assert.ok(!exists(root, 'assets/fonts/inter'));
  assert.ok(!exists(root, 'assets/textures'));
  assert.ok(exists(root, join('src', cta)));
});

test('check rejects bad metadata, inheritance, assets and unmatched or nested skin URLs', (t) => {
  const root = fixture(t);
  run(root, ['new', 'demo', '--extends', 'classic']);
  assert.match(
    run(root, ['check']),
    /Checked 2 skin package\(s\) against 8 slot/,
  );

  const data = readJson(root, join(demo, 'skin.json'));
  writeJson(root, join(demo, 'skin.json'), { ...data, name: 'unexpected' });
  assert.match(run(root, ['check'], { status: 1 }), /Invalid skin metadata/);
  writeJson(root, join(demo, 'skin.json'), { ...data, extends: 'lost' });
  assert.match(run(root, ['check'], { status: 1 }), /Unknown skin "lost"/);
  writeJson(root, join(demo, 'skin.json'), { ...data, extends: 'demo' });
  assert.match(run(root, ['check'], { status: 1 }), /inheritance cycle/);
  writeJson(root, join(demo, 'skin.json'), {
    ...data,
    assets: ['assets/missing'],
  });
  assert.match(run(root, ['check'], { status: 1 }), /Missing asset/);
  writeJson(root, join(demo, 'skin.json'), data);

  const stray = join(demo, 'components/stray/_stray-skin.scss');
  write(root, stray, colors);
  assert.match(run(root, ['check'], { status: 1 }), /no matching slot/);
  rmSync(join(root, stray));
  write(
    root,
    join(demo, 'lib/_nested.scss'),
    "@use 'emulsify-skin:components/cta/cta-skin';\n",
  );
  assert.match(
    run(root, ['check'], { status: 1 }),
    /Only a slot can load an emulsify-skin:/,
  );
});

test('refuses escaping or symlinked paths before changing other files', (t) => {
  const root = fixture(t);
  assert.match(
    run(root, ['new', '../unsafe'], { status: 1 }),
    /Invalid skin name/,
  );
  run(root, ['new', 'demo', '--extends', 'classic']);
  const project = readJson(root, projectFile);
  project.variant.structureImplementations.find(
    ({ name }) => name === 'components',
  ).directory = '../outside';
  writeJson(root, projectFile, project);
  assert.match(
    run(root, ['clear', 'cta', '--skin', 'demo'], { status: 1 }),
    /Path .* leaves/,
  );
  assert.ok(!exists(root, join(demo, cta)));

  project.variant.structureImplementations.find(
    ({ name }) => name === 'components',
  ).directory = 'src/components';
  writeJson(root, projectFile, project);
  mkdirSync(join(root, demo, 'components'), { recursive: true });
  symlinkSync(join(root, 'assets'), join(root, demo, 'components/cta'));
  assert.match(
    run(root, ['clear', 'cta', '--skin', 'demo'], { status: 1 }),
    /unexpected path/,
  );
  assert.ok(!exists(root, 'assets/_cta-skin.scss'));
  rmSync(join(root, demo, 'components/cta'));
  const data = readJson(root, join(demo, 'skin.json'));
  data.assets = ['assets/demo', '../outside'];
  writeJson(root, join(demo, 'skin.json'), data);
  write(root, 'assets/demo/logo.svg', 'demo');
  assert.match(run(root, ['remove', 'demo'], { status: 1 }), /Path .* leaves/);
  assert.ok(exists(root, demo));
  assert.ok(exists(root, 'assets/demo/logo.svg'));
});
