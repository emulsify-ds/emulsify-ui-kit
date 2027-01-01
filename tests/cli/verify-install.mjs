/**
 * @file Verify a fresh starter from the CLI matrix before rebuilding tokens.
 * Run from the starter root, with the source kit in GITHUB_WORKSPACE.
 */

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  globSync,
  readFileSync,
  readdirSync,
  statSync,
} from 'node:fs';
import { join, relative } from 'node:path';
import { verifyExtras } from './extra-files.mjs';

const {
  GITHUB_WORKSPACE: kit,
  STARTER_PLATFORM: platform,
  STARTER_SKIN: skin,
  STARTER_COLORWAYS: selection,
  STARTER_EXTRAS: extras = '',
} = process.env;
const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
const manifest = json(join(kit, 'system.emulsify.json'));
const variant = manifest.variants.find((entry) =>
  entry.platform.split('||').some((name) => name.trim() === platform),
);
const { project, system, variant: installed } = json('project.emulsify.json');
assert.deepEqual(
  installed.structureImplementations,
  variant.structureImplementations,
  'The CLI must preserve the structure roots and Storybook-only files',
);
const lock = json('emulsify.lock.json');
assert.equal(system.skin, skin);
assert.equal(lock.repository, system.repository);
assert.equal(lock.checkout, system.checkout);
for (const [path, { sha256 }] of Object.entries(lock.files)) {
  assert.equal(
    createHash('sha256').update(readFileSync(path)).digest('hex'),
    sha256,
    path,
  );
}

assert.deepEqual(
  globSync('src/util/**/*.{test,spec}.{js,mjs,cjs}'),
  [],
  'Utility tests belong in tests/util, outside the installed source',
);

const samples = Object.keys(lock.files).filter(
  (path) =>
    /^assets\/(audio|video|images\/example)\//u.test(path) &&
    !path.endsWith('.md'),
);
const bytes = samples.reduce((sum, path) => sum + statSync(path).size, 0);
assert.ok(bytes < 1_000_000, `Installed sample media total ${bytes} bytes`);
assert.deepEqual(
  samples.filter((path) => /\.(mp4|webm)$/u.test(path)),
  ['assets/video/flower.mp4'],
);
assert.ok(statSync('assets/video/flower.mp4').size < 300_000);
console.log(`Verified ${samples.length} sample files (${bytes} bytes).`);

const files = new Set();
function verifySource(path) {
  assert.ok(readFileSync(path).equals(readFileSync(join(kit, path))), path);
  assert.ok(lock.files[path], `Missing lock entry for ${path}`);
  files.add(path);
}
for (const filename of ['components.json', 'components.summary.json']) {
  verifySource(join('src', 'components', filename));
}
verifySource('config/emulsify-core/vite/plugins.js');

// The indexes describe the whole kit. The CLI lists this theme's selection.
const inventory = JSON.parse(
  execFileSync('emulsify', ['component', 'list', '--json'], {
    encoding: 'utf8',
  }),
);
assert.deepEqual(
  new Set(inventory.installed.map((name) => 'component:' + name)),
  new Set(
    lock.installedOwners.filter((owner) => owner.startsWith('component:')),
  ),
);
for (const file of variant.files.filter(({ path }) =>
  path.startsWith('./docs/agents/'),
)) {
  const path = join(file.destinationPath);
  assert.deepEqual(lock.files[path]?.owners, ['file:' + file.name], path);
  const source = readFileSync(join(kit, file.path), 'utf8');
  assert.equal(
    readFileSync(path, 'utf8'),
    source.replaceAll(`'${manifest.name}:`, `'${project.machineName}:`),
    path,
  );
}
for (const path of ['AGENTS.md', 'CLAUDE.md']) {
  assert.ok(!lock.files[path], path + ' belongs to the project');
}

// The starter owns its entry points. Installing the kit must only manage the
// setup beside them, including the toolbar addon and both Embed frames.
const storybook = 'config/emulsify-core/storybook';
for (const file of ['main.js', 'preview.js']) {
  assert.ok(
    !lock.files[join(storybook, file)],
    file + ' belongs to the project',
  );
}
for (const file of globSync(storybook + '/kit/**/*', { cwd: kit })) {
  if (!statSync(join(kit, file)).isFile()) continue;
  verifySource(file);
  assert.deepEqual(lock.files[file].owners, ['directory:storybook-kit'], file);
}

const { selected: selectedExtras, installed: extraFiles } = verifyExtras(
  kit,
  variant,
  lock,
  extras,
);
// Motion, the Icon gallery and non-Drupal behaviors work without tools.
for (const path of [
  'src/base/_editor-controls.twig',
  'src/base/icons/icons.twig',
  'src/util/behaviors.js',
]) {
  assert.deepEqual(
    lock.files[path]?.owners,
    ['directory:' + path.split('/')[1]],
    path,
  );
}

const selected = variant.skins.items.filter(({ name }) => name === skin);
const assetPaths = new Set(
  selected.flatMap(({ assets }) => assets.directories.map(({ path }) => path)),
);
const packages = variant.skins.items.flatMap((item) => [
  item.path,
  ...item.assets.directories.map(({ path }) => path),
]);
for (const path of new Set(packages)) {
  if (!assetPaths.has(path) && path !== selected[0]?.path) {
    assert.ok(!existsSync(path), `Unselected asset: ${path}`);
    continue;
  }
  for (const file of globSync(`${path}/**/*`, { cwd: kit })) {
    if (statSync(join(kit, file)).isFile()) verifySource(file);
  }
}
if (skin === 'none') {
  assert.ok(!existsSync('src/skins'));
  assert.ok(!existsSync('assets/textures'));
  // Drupal's empty starter ships assets/fonts/.gitkeep.
  if (existsSync('assets/fonts')) {
    assert.deepEqual(
      readdirSync('assets/fonts').filter((name) => name !== '.gitkeep'),
      [],
    );
  }
} else {
  for (const name of ['waves.png', 'contour.svg', 'dot-grid.svg']) {
    assert.ok(files.has(join('assets/textures', name)), name);
  }
}

verifySource('scripts/emulsify-colorway.mjs');
assert.ok(
  !existsSync('src/themes'),
  'A new install must not write legacy sources',
);
if (selection === 'none') {
  assert.ok(!existsSync('src/colorways'));
} else {
  const names =
    selection === 'all'
      ? variant.colorways.items.map(({ name }) => name)
      : selection.split(',');
  const expected = new Map([
    ['palette.tokens.json', 'colorway-shared'],
    ['colorways.json', 'colorway-shared'],
    ...names.map((name) => [name + '.tokens.json', 'colorway:' + name]),
  ]);
  assert.deepEqual(
    readdirSync('src/colorways').sort(),
    [...expected.keys()].sort(),
  );
  for (const [name, owner] of expected) {
    const path = join('src/colorways', name);
    verifySource(path);
    assert.ok(lock.installedOwners.includes(owner), owner);
    assert.deepEqual(lock.files[path].owners, [owner]);
    assert.equal(lock.files[path].source, path);
  }
}
console.log(
  `Verified ${Object.keys(lock.files).length} hashes, ${skin} skin assets and ${selection} colorways`,
);

const { machineName } = project;
const hasGuides = selectedExtras.some(({ group }) => group === 'guides');
const roots = [
  ...installed.structureImplementations
    // The Storybook-only root is declared even when no guide creates it.
    .filter(
      ({ name, directory }) =>
        name !== 'examples' || hasGuides || existsSync(directory),
    )
    .map(({ directory }) => directory),
  ...[...variant.directories, ...variant.files].map(
    ({ destinationPath }) => destinationPath,
  ),
];
for (const file of roots.flatMap((path) => {
  if (statSync(path).isFile()) return [path];
  return globSync('**/*', { cwd: path, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map(({ parentPath, name }) => join(parentPath, name));
}))
  files.add(relative('.', file));
// The optional Canvas SDCs must only appear at their original theme paths.
assert.ok(!existsSync('src/integrations/drupal-canvas'));
// Repository pages and unselected editor wrappers never belong to an install.
for (const root of ['src/storybook/', 'src/components/canvas/']) {
  const underRoot = (paths) =>
    new Set([...paths].filter((path) => path.startsWith(root)));
  assert.deepEqual(underRoot(files), underRoot(extraFiles), root);
}
for (const path of extraFiles) files.add(path);
const include =
  /(?:\{%-?\s*(?:include|embed)\s+|\binclude\s*\(\s*)(['"])([\w-]+):([\w-]+)\1/g;
let rewritten = 0;
for (const path of files) {
  const source = readFileSync(path);
  if (source.includes(manifest.name + ':')) {
    throw new Error('Source component ID left in installed file: ' + path);
  }
  if (!path.endsWith('.twig')) continue;
  for (const [, , prefix, name] of source.toString('utf8').matchAll(include)) {
    if (prefix !== machineName) {
      throw new Error(
        path +
          ': expected ' +
          machineName +
          ':' +
          name +
          ', got ' +
          prefix +
          ':' +
          name,
      );
    }
    rewritten += 1;
  }
}
if (!rewritten) throw new Error('No installed component ID includes found');
console.log(
  'Verified ' + rewritten + ' Twig component ID includes for ' + machineName,
);

let { components } = variant;
if (process.env.STARTER_ESSENTIALS === 'true') {
  const selected = new Set(
    components.filter(({ required }) => required).map(({ name }) => name),
  );
  for (const item of selectedExtras) {
    for (const name of item.dependency ?? []) selected.add(name);
  }
  // Visit transitive dependencies too. Forms also ships its nested directories
  // under its own owner, so check the selected scope against the CLI lock.
  for (const name of selected) {
    const component = components.find((item) => item.name === name);
    for (const child of component.dependency) selected.add(child);
  }
  assert.deepEqual(
    new Set(
      lock.installedOwners.filter((owner) => owner.startsWith('component:')),
    ),
    new Set([...selected].map((name) => 'component:' + name)),
  );
  components = components.filter(({ name }) => selected.has(name));
}
const declared = new Set(
  components.flatMap(({ npmDependencies }) =>
    Object.keys(npmDependencies ?? {}),
  ),
);
const starter = json('package.json');
const dependencyFields = [
  'dependencies',
  'devDependencies',
  'optionalDependencies',
  'peerDependencies',
];
const missing = [...declared].filter((name) =>
  dependencyFields.every((field) => !Object.hasOwn(starter[field] ?? {}, name)),
);
if (missing.length) {
  throw new Error(
    `Starter package.json is missing declared packages: ${missing.join(', ')}`,
  );
}
