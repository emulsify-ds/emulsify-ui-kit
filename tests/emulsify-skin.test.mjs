/**
 * @file Exercises skin package commands in isolated copies of the kit metadata.
 */

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { createSkinImporter } from '@emulsify/core/skins';
import { compileString } from 'sass';

const source = resolve(import.meta.dirname, '..');
const script = 'scripts/emulsify-skin.mjs';
const projectFile = 'project.emulsify.json';
const index = 'src/components/components.json';
const settings = 'src/skins/skins.json';
const classic = 'src/skins/classic';
const demo = 'src/skins/demo';
const base = 'base/_base-skin.scss';
const skinTokens = 'base/_tokens-skin.scss';
const navigation = 'components/navigation/base/_base-skin.scss';
const cta = 'components/cta/_cta-skin.scss';
const container = 'layout/container/_container-skin.scss';
const intro = 'layout/container/_container-intro-skin.scss';
const forms = 'components/forms/_forms-skin.scss';
const radio = 'components/forms/radio/_radio-skin.scss';
const input = 'components/forms/form-input/_form-input-skin.scss';
const colors = '.sample { color: var(--clr-body); }\n';

function beside(skin, slot) {
  return join('src', dirname(slot), 'skins', basename(skin), basename(slot));
}

function isolatedProject(t) {
  const root = mkdtempSync(join(tmpdir(), 'emulsify-skin-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const path of [projectFile, script, 'src/tokens', 'src/util']) {
    cpSync(join(source, path), join(root, path), { recursive: true });
  }
  symlinkSync(join(source, 'node_modules'), join(root, 'node_modules'));
  return root;
}

function fixture(t, { legacy = false } = {}) {
  const root = isolatedProject(t);
  for (const path of [
    index,
    `src/${skinTokens}`,
    'src/base/_config.scss',
    'src/base/utility/_layers.scss',
  ]) {
    const destination = join(root, path);
    mkdirSync(dirname(destination), { recursive: true });
    copyFileSync(join(source, path), destination);
  }
  for (const path of ['src/colorways', join(classic, 'tokens')]) {
    cpSync(join(source, path), join(root, path), { recursive: true });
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
      legacy ? join(classic, path) : beside(classic, path),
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

function run(root, args, { status = 0, skin = '', file = script } = {}) {
  const result = spawnSync(process.execPath, [file, ...args], {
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

test('the Orchard guide example builds from Structure only', (t) => {
  const root = isolatedProject(t);
  const example = join(source, 'tests/fixtures/orchard');
  const src = join(root, 'src');
  for (const path of ['base', 'components/cta', 'components/heading']) {
    cpSync(join(source, 'src', path), join(src, path), {
      recursive: true,
      filter: (file) => basename(file) !== 'skins',
    });
  }
  cpSync(join(example, 'src'), src, { recursive: true });
  run(root, ['use', 'orchard']);
  run(root, [], { file: 'src/tokens/build-tokens.mjs' });
  assert.match(run(root, ['check']), /Checked 1 skin package/u);

  const compile = (entry) =>
    compileString(`@use '${entry}';`, {
      loadPaths: [src],
      importers: [createSkinImporter({ projectDir: root, skin: 'orchard' })],
    }).css;
  const baseCss = compile('base/base');
  assert.match(baseCss, /--r-md: 1rem;/u);
  assert.match(baseCss, /body \{\s+font-family: var\(--ff-body,/u);
  assert.match(
    compile('components/cta/cta'),
    /border-radius: var\(--cta-border-radius, var\(--r-md\)\);/u,
  );
  const heading = compile('components/heading/heading');
  assert.equal(
    heading.slice(heading.lastIndexOf('@media all')),
    read(example, 'heading.css').trim(),
  );
});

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
  assert.deepEqual(readdirSync(join(root, demo, 'tokens')), []);
  assert.match(read(root, beside(demo, skinTokens)), /--r-md: 0\.625rem;/u);
  assert.deepEqual(readJson(root, join(demo, 'skin.json')), {
    name: 'demo',
    label: 'Demo',
    extends: 'classic',
    assets: [],
    hooks: [],
  });
  assert.ok(!exists(root, beside(demo, cta)));
  assert.deepEqual(readdirSync(join(root, dirname(beside(demo, base)))), [
    '_tokens-skin.scss',
  ]);
  assert.ok(!exists(root, join(demo, skinTokens)));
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
    beside(classic, cta),
    '// Classic styles Call to Action.\n' + colors,
  );
  write(
    root,
    beside(classic, intro),
    '// Add the skin styles for the introduction here.\n',
  );
  write(root, join(classic, 'lib/_helper.scss'), '$token: 1;\n');
  write(root, beside(classic, 'base/_fonts.scss'), '.fonts {}\n');
  run(root, ['new', 'demo', '--copy', 'classic', '--label', 'Demo']);
  assert.deepEqual(readJson(root, join(demo, 'skin.json')), {
    ...readJson(root, join(classic, 'skin.json')),
    name: 'demo',
    label: 'Demo',
  });
  assert.equal(
    read(root, beside(demo, cta)),
    '// Demo skin for Call to Action.\n' + colors,
  );
  assert.equal(
    read(root, beside(demo, intro)),
    '// Demo skin for the introduction.\n',
  );
  assert.equal(read(root, join(demo, 'lib/_helper.scss')), '$token: 1;\n');
  assert.equal(read(root, beside(demo, 'base/_fonts.scss')), '.fonts {}\n');
  assert.equal(
    read(root, join(demo, 'tokens/shape.tokens.json')),
    read(root, join(classic, 'tokens/shape.tokens.json')),
  );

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

for (const legacy of [true, false]) {
  test(`copy moves ${legacy ? 'package' : 'beside'} modules and rebases Sass loads to the new skin`, (t) => {
    const root = fixture(t, { legacy });
    const source = legacy ? join(classic, cta) : beside(classic, cta);
    const helper = legacy
      ? '../../lib/helper'
      : '../../../../skins/classic/lib/helper';
    write(
      root,
      source,
      `@use '${helper}';\n.sample { margin: helper.$token; }\n`,
    );
    write(root, join(classic, 'lib/_helper.scss'), '$token: 11px;\n');
    write(
      root,
      legacy ? join(classic, skinTokens) : beside(classic, skinTokens),
      '// generated\n',
    );
    assert.match(
      run(root, ['new', 'demo', '--copy', 'classic', '--dry-run']),
      /Would create src\/components\/cta\/skins\/demo\/_cta-skin.scss/u,
    );
    assert.ok(!exists(root, demo));
    assert.ok(!exists(root, beside(demo, cta)));
    run(root, ['new', 'demo', '--copy', 'classic']);
    assert.match(run(root, ['check']), /Checked 2 skin package/u);
    assert.equal(exists(root, beside(classic, skinTokens)), !legacy);
    assert.ok(!exists(root, join(demo, cta)));
    assert.ok(!exists(root, join(demo, skinTokens)));
    assert.match(read(root, beside(demo, skinTokens)), /--r-md: 0\.625rem;/u);
    assert.match(read(root, beside(demo, cta)), /skins\/demo\/lib\/helper/u);
    run(root, ['use', 'demo']);
    run(root, ['remove', 'classic']);
    assert.match(run(root, ['check']), /Checked 1 skin package/u);
    const { css } = compileString("@use 'components/cta/cta-skin';", {
      loadPaths: [join(root, 'src')],
      importers: [createSkinImporter({ projectDir: root, skin: 'demo' })],
    });
    assert.match(css, /margin: 11px/u);
  });
}

test('a failed token build cleans up the new package and its copied modules', (t) => {
  const root = fixture(t);
  write(root, 'src/tokens/build-tokens.mjs', 'process.exit(1);\n');
  run(root, ['new', 'demo', '--copy', 'classic'], { status: 1 });
  assert.ok(!exists(root, demo));
  assert.ok(!exists(root, dirname(beside(demo, cta))));
  assert.ok(exists(root, beside(classic, cta)));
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
  assert.ok(!exists(root, beside(demo, intro)));
  run(root, ['use', 'demo']);
  run(root, ['override', 'cta', 'container']);
  for (const path of [cta, container, intro]) {
    assert.match(read(root, beside(demo, path)), /\/\/ Demo skin for/);
    assert.ok(read(root, beside(demo, path)).endsWith(colors));
  }
  const custom = '// Existing project design.\n.sample { color: orange; }\n';
  write(root, beside(demo, cta), custom);
  assert.match(run(root, ['override', 'cta']), /No changes needed/);
  assert.equal(read(root, beside(demo, cta)), custom);
  assert.match(
    run(root, ['clear', 'cta', '--dry-run']),
    /Would update .*_cta-skin\.scss/,
  );
  assert.equal(read(root, beside(demo, cta)), custom);
  run(root, ['clear', 'cta']);
  assert.equal(
    read(root, beside(demo, cta)),
    '// Demo skin for Call to Action. This slot emits no styles.\n',
  );
  assert.ok(read(root, beside(classic, cta)).endsWith(colors));

  run(root, ['clear', 'base']);
  assert.ok(exists(root, beside(demo, navigation)));
  assert.ok(!exists(root, beside(demo, base)));
  run(root, ['clear', '--base']);
  assert.equal(
    read(root, beside(demo, base)),
    '// Demo skin for Base. This slot emits no styles.\n',
  );

  run(root, ['override', 'forms']);
  assert.ok(exists(root, beside(demo, forms)));
  assert.ok(exists(root, beside(demo, radio)));
  assert.ok(!exists(root, beside(demo, input)));
  assert.match(
    run(root, ['override', 'form-input', 'unknown'], { status: 1 }),
    /Unknown component or layout/,
  );
  assert.ok(!exists(root, beside(demo, input)));
  run(root, ['use', 'none']);
  assert.match(
    run(root, ['clear', 'cta'], { status: 1 }),
    /Choose an installed skin/,
  );
  run(root, ['clear', 'form-input', '--skin', 'demo']);
  assert.ok(exists(root, beside(demo, input)));
});

test('an override keeps a relative helper beside the parent slot available', (t) => {
  const root = fixture(t);
  write(
    root,
    beside(classic, base),
    "// Classic skin for Base.\n@use 'sass:meta';\n@include meta.load-css('./fonts');\n",
  );
  write(root, beside(classic, 'base/_fonts.scss'), '.fonts {}\n');
  run(root, ['new', 'demo', '--extends', 'classic']);
  run(root, ['override', '--base', '--skin', 'demo']);
  assert.match(
    read(root, beside(demo, base)),
    /load-css\('\.\.\/classic\/fonts'\)/,
  );
  assert.ok(!exists(root, beside(demo, 'base/_fonts.scss')));
});

test('overrides inherited package modules beside the slot and migrates cleared legacy modules', (t) => {
  const root = fixture(t, { legacy: true });
  write(
    root,
    join(classic, base),
    "@use 'sass:meta';\n@include meta.load-css('./fonts');\n",
  );
  write(root, join(classic, 'base/_fonts.scss'), '.fonts {}\n');
  run(root, ['new', 'demo', '--extends', 'classic']);
  run(root, ['override', '--base', '--skin', 'demo']);
  assert.match(read(root, beside(demo, base)), /skins\/classic\/base\/fonts/u);
  write(root, join(demo, cta), colors);
  const clear = ['clear', 'cta', '--skin', 'demo'];
  assert.match(
    run(root, [...clear, '--dry-run']),
    /Would remove src\/skins\/demo\/components\/cta/u,
  );
  assert.equal(read(root, join(demo, cta)), colors);
  run(root, clear);
  assert.match(read(root, beside(demo, cta)), /emits no styles/u);
  assert.ok(!exists(root, join(demo, cta)));
  assert.match(run(root, ['check']), /Checked 2 skin package/u);
});

test('overrides preserve plain CSS and directory-index modules', (t) => {
  const root = fixture(t);
  const plain = beside(classic, 'components/cta/cta-skin.css');
  const indexed = join(
    dirname(beside(classic, container)),
    'container-skin/_index.scss',
  );
  rmSync(join(root, beside(classic, cta)));
  rmSync(join(root, beside(classic, container)));
  write(root, plain, colors);
  write(root, indexed, colors);
  run(root, ['new', 'demo', '--extends', 'classic']);
  run(root, ['override', 'container', 'cta', '--skin', 'demo']);
  for (const path of [plain, indexed]) {
    const override = path.replace('skins/classic', 'skins/demo');
    assert.ok(read(root, override).endsWith(colors));
  }
  assert.match(run(root, ['check']), /Checked 2 skin package/u);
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
  assert.ok(exists(root, 'src/foundation/skins/demo/_tokens-skin.scss'));
  assert.ok(!exists(root, 'src/base'));
  run(root, ['override', '--base', 'cta', 'container', '--skin', 'demo']);
  for (const path of [base, cta, container, intro])
    assert.ok(
      exists(
        root,
        beside(demo, path)
          .replace('/components/', '/widgets/')
          .replace('/base/', '/foundation/')
          .replace('/layout/', '/regions/'),
      ),
    );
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
  data.assets = ['src/components/cta'];
  writeJson(root, join(demo, 'skin.json'), data);
  assert.match(
    run(root, ['remove', 'demo'], { status: 1 }),
    /unexpected asset path/u,
  );
  assert.ok(exists(root, beside(classic, cta)));
  data.assets = ['src/base/utility'];
  writeJson(root, join(demo, 'skin.json'), data);
  assert.match(
    run(root, ['remove', 'demo'], { status: 1 }),
    /unexpected asset path/u,
  );
  assert.ok(exists(root, 'src/base/utility/_layers.scss'));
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
  for (const path of [
    base,
    skinTokens,
    navigation,
    cta,
    container,
    forms,
    radio,
    input,
  ])
    assert.ok(!exists(root, dirname(beside(classic, path))));
  assert.match(run(root, ['check']), /Checked 0 skin package/);
});

test('check rejects bad metadata, inheritance, assets and unmatched or nested skin URLs', (t) => {
  const root = fixture(t);
  run(root, ['new', 'demo', '--extends', 'classic']);
  assert.match(
    run(root, ['check']),
    /Checked 2 skin package\(s\) against 9 slot/,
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

test('check rejects duplicate locations, orphan skin folders and modules missing their slot', (t) => {
  const root = fixture(t);
  write(root, join(classic, cta), colors);
  for (const command of [['check'], ['new', 'demo', '--copy', 'classic']]) {
    const output = run(root, command, { status: 1 });
    assert.match(output, /Ambiguous skin module/u);
    assert.ok(output.includes(beside(classic, cta)));
    assert.ok(output.includes(join(classic, cta)));
  }
  assert.ok(!exists(root, demo));
  rmSync(join(root, classic, cta));
  write(root, beside(demo, cta), colors);
  assert.match(
    run(root, ['check'], { status: 1 }),
    /No installed skin for .*skins\/demo/u,
  );
  rmSync(join(root, dirname(beside(demo, cta))), { recursive: true });
  rmSync(join(root, 'src', cta));
  assert.match(run(root, ['check'], { status: 1 }), /no matching slot/u);
});

test('elevation resolves DTCG shadows into neutral, inheritable skin settings', (t) => {
  const root = fixture(t);
  const file = 'src/tokens/build-tokens.mjs';
  run(root, ['new', 'demo', '--extends', 'classic']);
  const local = join(demo, 'tokens/elevation.tokens.json');
  const near = {
    offsetX: '0',
    offsetY: { value: 1, unit: 'px' },
    blur: '2px',
    spread: '0',
    color: { colorSpace: 'srgb', components: [0, 0, 0], alpha: 0.08 },
  };
  const far = {
    offsetX: '0',
    offsetY: '10px',
    blur: '24px',
    spread: '-12px',
    color: 'light-dark(rgb(0 0 0 / 34%), rgb(0 0 0 / 60%))',
  };
  writeJson(root, local, {
    elevation: {
      raised: { $type: 'shadow', $value: near },
      lifted: { $type: 'shadow', $value: [near, far] },
      floating: { $value: '{elevation.lifted}' },
    },
  });
  run(root, [], { file });
  const first = '0 1px 2px 0 rgb(0 0 0 / 8%)';
  const both = `${first}, 0 10px 24px -12px ${far.color}`;
  const { reference } = readJson(root, 'src/base/tokens/tokens.json');
  const roles = reference.filter(({ name }) => name.startsWith('--el-'));
  assert.deepEqual(
    roles.map(({ name }) => name),
    ['--el-flat', '--el-raised', '--el-lifted', '--el-floating', '--el-modal'],
  );
  const css = read(root, beside(demo, skinTokens)).replace(/\s+/gu, ' ');
  const [fallback, adaptive] = css.split(
    '@supports (color: light-dark(white, black))',
  );
  assert.ok(
    fallback.includes(
      `--el-lifted: ${first}, 0 10px 24px -12px rgb(0 0 0 / 34%);`,
    ),
  );
  assert.ok(adaptive.includes(`--el-lifted: ${both};`));
  assert.doesNotMatch(read(root, beside(classic, skinTokens)), /--el-/u);
  for (const { name, value, neutral, tier, type } of roles) {
    assert.equal(type, 'shadow');
    assert.equal(tier, 'skin');
    assert.equal(neutral, 'none');
    assert.equal(value.classic, 'none');
    assert.ok(css.includes(`${name}: ${value.demo};`));
  }
  assert.deepEqual(
    roles.map(({ value }) => value.demo),
    ['none', first, both, both, 'none'],
  );
  assert.doesNotMatch(
    read(root, 'src/base/tokens/_custom-properties.scss'),
    /--el-/u,
  );

  writeJson(root, local, {
    elevation: { raised: { $value: [near, { ...far, blur: '-1px' }] } },
  });
  assert.match(
    run(root, [], { file, status: 1 }),
    /"elevation.raised" must have type "shadow"/u,
  );
});

test('motion categories inherit legacy timing until a skin sets its own values', (t) => {
  const root = fixture(t);
  run(root, ['new', 'demo', '--extends', 'classic']);
  writeJson(root, join(demo, 'tokens/motion.tokens.json'), {
    motion: {
      duration: { $value: '300ms' },
      'duration-feedback': { $value: '120ms' },
      'distance-sm': { $value: '2px' },
      'easing-settle': { $value: 'linear(0, 1.02, 1)' },
    },
  });
  run(root, [], { file: 'src/tokens/build-tokens.mjs' });
  const { reference } = readJson(root, 'src/base/tokens/tokens.json');
  const token = (key) => reference.find(({ name }) => name === '--mo-' + key);
  for (const category of ['feedback', 'spatial', 'structural', 'entrance']) {
    const { value, neutral } = token('duration-' + category);
    assert.equal(neutral, token('duration').neutral);
    assert.equal(value.classic, '0.333s');
    assert.equal(value.demo, category === 'feedback' ? '120ms' : '300ms');
  }
  assert.equal(
    token('easing-settle').value.classic,
    token('easing').value.classic,
  );
  assert.equal(token('easing-settle').neutral, token('easing').neutral);
  const css = read(root, beside(demo, skinTokens));
  assert.match(css, /--mo-duration-feedback: 120ms;/u);
  assert.match(css, /--mo-distance-sm: 2px;/u);
  assert.match(css, /--mo-easing-settle: linear\(0, 1\.02, 1\);/u);
  assert.doesNotMatch(
    read(root, beside(classic, skinTokens)),
    /--mo-(?:duration-|distance-|easing-settle)/u,
  );

  writeJson(
    root,
    join(demo, 'tokens/motion.tokens.json'),
    readJson(source, 'src/skins/air/tokens/motion.tokens.json'),
  );
  run(root, [], { file: 'src/tokens/build-tokens.mjs' });
  const air = read(root, beside(demo, skinTokens));
  assert.match(air, /--mo-duration: var\(--mo-duration-structural\);/u);
  assert.match(air, /--mo-duration-structural: 360ms;/u);
});

test('token reference follows motion call sites through a shared mixin', (t) => {
  const root = fixture(t);
  write(
    root,
    'src/base/_motions.scss',
    `
@mixin preview-motion {
  @include state-transition((color, translate), $category: (feedback, spatial), $settle: true);
  @include slide-in('top', 8, $category: entrance);
}`,
  );
  write(root, 'src/components/cta/cta.component.yml', 'name: CTA');
  write(root, beside(classic, cta), '.cta { @include preview-motion; }');
  run(root, [], { file: 'src/tokens/build-tokens.mjs' });
  const { reference } = readJson(root, 'src/base/tokens/tokens.json');
  assert.deepEqual(
    reference
      .filter(
        ({ name, components }) =>
          name.startsWith('--mo-') && components.includes('cta'),
      )
      .map(({ name }) => name),
    [
      '--mo-duration',
      '--mo-easing',
      '--mo-duration-feedback',
      '--mo-duration-spatial',
      '--mo-duration-entrance',
      '--mo-easing-settle',
      '--mo-distance-md',
    ],
  );
});

test('only a moving press label reads the settle curve', (t) => {
  const root = fixture(t);
  write(root, 'src/components/cta/cta.component.yml', 'name: CTA');
  write(root, beside(classic, cta), '.cta { @include interaction.press; }');
  const readers = () => {
    run(root, [], { file: 'src/tokens/build-tokens.mjs' });
    return readJson(root, 'src/base/tokens/tokens.json')
      .reference.filter(
        ({ name, components }) =>
          name.startsWith('--mo-') && components.includes('cta'),
      )
      .map(({ name }) => name);
  };
  const press = readers();
  assert.deepEqual(press, [
    '--mo-duration',
    '--mo-easing',
    '--mo-duration-feedback',
    '--mo-duration-spatial',
  ]);
  write(
    root,
    beside(classic, cta),
    ".cta { @include interaction.press($label: '.cta__label', $properties: color); }",
  );
  const moving = readers();
  for (const name of [
    ...press,
    '--mo-easing-enter',
    '--mo-easing-exit',
    '--mo-easing-settle',
  ]) {
    assert.ok(moving.includes(name), name);
  }
});

const download = {
  name: 'demo',
  label: 'River delta',
  extends: 'classic',
  version: '2.0.0-beta.1',
  tokens: {
    '--ff-primary': 'Georgia, serif',
    '--ff-body': 'Georgia, serif',
    '--r-lg': '2rem',
    '--el-raised': '0 1px 2px 0 light-dark(rgb(0 0 0 / 8%), rgb(0 0 0 / 30%))',
  },
  settings: {
    '--space-16': '1.25rem',
    '--cta-background-color': 'var(--clr-link)',
  },
};

test('skin:new --from previews and installs a download in a Classic-only theme', (t) => {
  const root = fixture(t);
  const file = 'demo.skin.json';
  const args = ['new', '--from', file];
  writeJson(root, file, download);
  const preview = run(root, [...args, '--dry-run']);
  assert.match(preview, /src\/skins\/demo\/skin\.json/u);
  assert.match(preview, /src\/skins\/demo\/tokens\/skin\.tokens\.json/u);
  assert.match(preview, /src\/base\/skins\/demo\/_tokens-skin\.scss/u);
  assert.match(preview, /tokens:build and skin:check/u);
  assert.ok(!exists(root, demo));
  assert.ok(!exists(root, 'src/base/tokens/tokens.json'));
  assert.ok(!exists(root, beside(classic, skinTokens)));
  assert.match(run(root, args), /Checked 2 skin package/u);
  const skin = readJson(root, join(demo, 'skin.json'));
  assert.equal(skin.label, download.label);
  assert.equal(skin.extends, 'classic');
  assert.deepEqual(skin.settings, download.settings);
  const source = readJson(root, join(demo, 'tokens/skin.tokens.json'));
  assert.equal(source.radius.lg.$value, '2rem');
  assert.equal(source.elevation.raised.$value[0].blur, '2px');
  assert.ok(!source.space);
  const css = read(root, beside(demo, skinTokens));
  assert.match(css, /--ff-primary: Georgia, serif;/u);
  assert.match(css, /--ff-heading: Inter,/u);
  assert.match(css, /--r-lg: 2rem;/u);
  assert.match(css, /--r-xl: 1\.25rem;/u);
  assert.match(css, /--el-raised: 0 1px 2px 0 light-dark/u);
  assert.match(css, /--space-16: 1\.25rem;/u);
  assert.match(css, /--cta-background-color: var\(--clr-link\);/u);
  assert.match(run(root, args, { status: 1 }), /already exists/u);
  assert.equal(read(root, beside(demo, skinTokens)), css);
  assert.match(run(root, ['list']), /Active skin: classic/u);
  run(root, ['use', 'demo']);
  assert.match(run(root, ['list']), /Active skin: demo/u);
});

test('skin:new --from rejects ambiguous commands and invalid downloads', (t) => {
  const root = fixture(t);
  const file = 'demo.skin.json';
  const args = ['new', '--from', file];
  run(root, [], { file: 'src/tokens/build-tokens.mjs' });
  for (const extra of [
    ['demo'],
    ['--copy', 'classic'],
    ['--extends', 'classic'],
    ['--label', 'Test'],
  ]) {
    assert.match(run(root, [...args, ...extra], { status: 1 }), /Usage:/u);
  }
  for (const [patch, message] of [
    [{ name: '../demo' }, /skin name/u],
    [{ name: 'none' }, /skin name/u],
    [{ label: 'A\nB' }, /single-line/u],
    [{ extends: 'air' }, /installed starting skin/u],
    [{ name: 'classic' }, /already exists/u],
    [{ extra: {} }, /Unknown skin file field/u],
    [{ version: 42 }, /version/u],
    [{ tokens: { '--space-16': '1rem' } }, /Unknown skin token/u],
    [{ tokens: { '--r-lg': 'red' } }, /valid dimension/u],
    [{ tokens: { '--ff-heading': '"#{danger()}"' } }, /interpolation/u],
    [{ settings: { '--cta-background-color': 'red' } }, /colour role/u],
    [{ settings: { '--space-16': 12 } }, /serialize/u],
  ]) {
    writeJson(root, file, { ...download, ...patch });
    assert.match(run(root, args, { status: 1 }), message);
    assert.ok(!exists(root, demo));
  }
});

test('a failed check after import rolls back the new package and token index', (t) => {
  const root = fixture(t);
  const file = 'demo.skin.json';
  writeJson(root, file, download);
  rmSync(join(root, 'assets/textures'), { recursive: true });
  assert.match(
    run(root, ['new', '--from', file], { status: 1 }),
    /Missing asset/u,
  );
  assert.ok(!exists(root, demo));
  assert.ok(!exists(root, beside(demo, skinTokens)));
  assert.deepEqual(
    Object.keys(readJson(root, 'src/base/tokens/tokens.json').skins),
    ['classic'],
  );
});

test('skin settings inherit, stay in the skin layer and rebind local color roles', (t) => {
  const root = fixture(t);
  const parent = join(classic, 'skin.json');
  const settings = {
    '--space-16': '1.25rem',
    '--space-section': '3rem',
    '--cta-background-color': 'var(--clr-link)',
  };
  writeJson(root, parent, { ...readJson(root, parent), settings });
  run(root, ['new', 'demo', '--extends', 'classic']);
  const child = join(demo, 'skin.json');
  const changes = {
    '--content-width': '80rem',
    '--space-section': '4rem',
    '--cta-background-color': 'var(--clr-highlight)',
  };
  writeJson(root, child, { ...readJson(root, child), settings: changes });
  run(root, [], { file: 'src/tokens/build-tokens.mjs' });
  run(root, ['check']);
  const built = readJson(root, 'src/base/tokens/tokens.json');
  assert.deepEqual(built.skins.classic.settings, settings);
  assert.deepEqual(built.skins.demo.settings, { ...settings, ...changes });
  const compile = (skin) =>
    compileString("@use 'base/tokens-skin';", {
      loadPaths: [join(root, 'src')],
      importers: [createSkinImporter({ projectDir: root, skin })],
    }).css;
  const css = compile('demo');
  assert.match(
    css,
    /@layer emulsify\.base\.skin \{[\s\S]+--r-md: .+;[\s\S]+--content-width: 80rem;/u,
  );
  assert.match(css, /--space-16: 1\.25rem;/u);
  assert.match(css, /--space-section: 4rem;/u);
  assert.match(
    css,
    /:where\(\[data-component-colorway\]\) \{\s*--cta-background-color: var\(--clr-highlight\);\s*\}/u,
  );
  assert.equal(css.match(/--cta-background-color:/gu).length, 2);
  assert.doesNotMatch(compile('classic'), /--content-width:|--clr-highlight/u);
  assert.doesNotMatch(compile('none'), /--space-section:/u);
  run(root, ['new', 'copy', '--copy', 'demo']);
  assert.deepEqual(
    readJson(root, 'src/skins/copy/skin.json').settings,
    changes,
  );
});

test('skin:check and the build reject invalid settings before writing CSS', (t) => {
  const root = fixture(t);
  const file = 'src/tokens/build-tokens.mjs';
  const path = join(classic, 'skin.json');
  const metadata = readJson(root, path);
  run(root, [], { file });
  const css = read(root, beside(classic, skinTokens));
  for (const settings of [
    [],
    { '--unknown': '2rem' },
    { '--cta-background-color': '#123456' },
    { '--space-16': '1rem; --clr-link: red' },
    { '--space-16': '"#{2px + 1px}"' },
    { '--r-md': '1rem' },
  ]) {
    writeJson(root, path, { ...metadata, settings });
    assert.match(run(root, ['check'], { status: 1 }), /classic\/skin\.json/u);
    assert.match(run(root, [], { file, status: 1 }), /classic\/skin\.json/u);
    assert.equal(read(root, beside(classic, skinTokens)), css);
  }
});

test('a child overrides one skin token without changing the inherited tokens', (t) => {
  const root = fixture(t);
  const build = 'src/tokens/build-tokens.mjs';
  run(root, ['new', 'demo', '--extends', 'classic']);
  const local = join(demo, 'tokens/shape.tokens.json');
  writeJson(root, local, { radius: { md: { $value: '1rem' } } });
  run(root, [], { file: build });

  const compile = (skin) =>
    compileString("@use 'base/tokens-skin';", {
      loadPaths: [join(root, 'src')],
      importers: [createSkinImporter({ projectDir: root, skin })],
    }).css;
  const classicCss = compile('classic');
  const demoCss = compile('demo');
  assert.match(
    classicCss,
    /@layer emulsify\.base\.skin \{[\s\S]+--r-md: 0\.625rem;/u,
  );
  assert.equal(
    demoCss,
    classicCss.replace('--r-md: 0.625rem;', '--r-md: 1rem;'),
  );
  assert.doesNotMatch(compile('none'), /--r-md/);
  const built = readJson(root, 'src/base/tokens/tokens.json');
  assert.deepEqual(
    built.reference.find(({ name }) => name === '--r-md').value,
    {
      classic: '0.625rem',
      demo: '1rem',
    },
  );
  assert.deepEqual(built.skins.demo, {
    label: 'demo',
    hooks: [],
    extends: 'classic',
  });
  assert.doesNotMatch(
    read(root, 'src/base/tokens/_custom-properties.scss'),
    /--r-md/,
  );
  run(root, ['clear', '--base', '--skin', 'demo']);
  assert.equal(compile('demo'), demoCss);

  writeJson(root, local, { radius: { unknown: { $value: '1rem' } } });
  assert.match(
    run(root, [], { file: build, status: 1 }),
    /unknown token "radius\.unknown"/u,
  );
  writeJson(root, local, { radius: { md: { $value: 'purple' } } });
  assert.match(
    run(root, [], { file: build, status: 1 }),
    /"radius\.md" must have type "dimension"/u,
  );
  writeJson(root, local, {
    radius: { md: { $value: '1rem', $type: 'color' } },
  });
  assert.match(
    run(root, [], { file: build, status: 1 }),
    /"radius\.md" must have type "dimension"/u,
  );
  writeJson(root, join(classic, 'skin.json'), {
    ...readJson(root, join(classic, 'skin.json')),
    extends: 'demo',
  });
  assert.match(
    run(root, [], { file: build, status: 1 }),
    /Skin inheritance cycle: classic -> demo -> classic/u,
  );
  assert.equal(
    read(root, beside(demo, skinTokens)).includes('--r-md: 1rem;'),
    true,
  );
});

test('new refuses to rebuild a symlinked skin token module', (t) => {
  const root = fixture(t);
  const target = 'assets/textures/tile.png';
  symlinkSync(join(root, target), join(root, beside(classic, skinTokens)));
  assert.match(
    run(root, ['new', 'demo', '--extends', 'classic'], { status: 1 }),
    /unexpected path/u,
  );
  assert.equal(read(root, target), 'texture');
  assert.ok(!exists(root, demo));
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
  assert.ok(!exists(root, beside(demo, cta)));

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
  const folder = join(root, dirname(beside(demo, cta)));
  symlinkSync(join(root, 'assets'), folder);
  for (const command of [
    ['clear', 'cta', '--skin', 'demo'],
    ['remove', 'demo'],
    ['check'],
  ])
    assert.match(run(root, command, { status: 1 }), /unexpected path/u);
  assert.ok(!exists(root, 'assets/_cta-skin.scss'));
  assert.ok(exists(root, demo));
  rmSync(folder);
  const data = readJson(root, join(demo, 'skin.json'));
  data.assets = ['assets/demo', '../outside'];
  writeJson(root, join(demo, 'skin.json'), data);
  write(root, 'assets/demo/logo.svg', 'demo');
  assert.match(run(root, ['remove', 'demo'], { status: 1 }), /Path .* leaves/);
  assert.ok(exists(root, demo));
  assert.ok(exists(root, 'assets/demo/logo.svg'));
});
