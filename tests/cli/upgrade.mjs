/**
 * @file Upgrade a disposable starter from step 97 to the CI checkout.
 * Run with the candidate's CLI on PATH and tokens:build configured.
 */

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  readdirSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';

const kit = process.env.GITHUB_WORKSPACE;
const cli = (...args) => execFileSync('emulsify', args, { stdio: 'inherit' });
const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
const bytes = (data) => Buffer.from(JSON.stringify(data, null, 2) + '\n');
const hash = (path) =>
  createHash('sha256').update(readFileSync(path)).digest('hex');
const lockPath = 'emulsify.lock.json';
const before = json(lockPath);
const project = json('project.emulsify.json').project;
assert.equal(project.platform, process.env.STARTER_PLATFORM ?? 'drupal');
assert.equal(before.repository, kit);
assert.equal(before.checkout, 'emulsify-ci-step97');
for (const [path, entry] of Object.entries(before.files)) {
  assert.equal(hash(path), entry.sha256, path);
}

const palette = 'src/themes/palette.tokens.json';
const mapping = 'src/themes/project-sky.tokens.json';
const component = 'src/components/cta/cta.twig';
const missing = 'src/components/status/status.component.yml';
for (const path of [palette, component, missing]) {
  assert.ok(before.files[path], path);
}
const edited = json(palette);
edited.palette.brand['100'].$description = 'Edited by the project.';
const custom = json('src/themes/sea-salt.tokens.json');
custom.light.body.$description = 'Sets the body color in Project Sky light.';
const edits = new Map([
  [palette, bytes(edited)],
  [mapping, bytes(custom)],
  [
    component,
    Buffer.from(readFileSync(component, 'utf8') + '\n{# Project CTA #}\n'),
  ],
]);
for (const [path, contents] of edits) {
  writeFileSync(path, contents, { flag: path === mapping ? 'wx' : 'w' });
}
unlinkSync(missing);

function install() {
  const saved = readFileSync(lockPath);
  cli('system', 'detach', '--yes');
  assert.deepEqual(readFileSync(lockPath), saved, 'Detach must keep the lock');
  cli(
    'system',
    'install',
    '--repository',
    kit,
    '--checkout',
    'emulsify-ci-system',
    '--all',
    '--yes',
  );
}

install();
const { system } = json('project.emulsify.json');
const after = json(lockPath);
assert.equal(system.repository, kit);
assert.equal(system.checkout, 'emulsify-ci-system');
assert.equal(after.repository, system.repository);
assert.equal(after.checkout, system.checkout);
for (const [path, contents] of edits) {
  const target = path.replace('src/themes/', 'src/colorways/');
  assert.deepEqual(readFileSync(target), contents, target);
}
assert.deepEqual(
  readFileSync(missing),
  readFileSync(join(kit, missing)),
  missing,
);
assert.ok(after.files[missing], missing);
assert.ok(!existsSync('src/themes') || !readdirSync('src/themes').length);
assert.ok(
  !after.files['src/colorways/project-sky.tokens.json'],
  'Project mapping stays unmanaged',
);

// The lock records installed bytes, never the local edits.
const moved = 'src/colorways/palette.tokens.json';
assert.deepEqual(after.files[component], before.files[component]);
assert.equal(after.files[moved].sha256, before.files[palette].sha256);
for (const [path, entry] of Object.entries(after.files)) {
  assert.ok(!path.startsWith('src/themes/'), path);
  assert.ok(existsSync(join(kit, entry.source)), path);
  assert.ok(entry.owners.length, path);
  for (const owner of entry.owners) {
    assert.ok(after.installedOwners.includes(owner), path);
  }
  if (path !== component && path !== moved) {
    assert.equal(hash(path), entry.sha256, path);
  }
}
for (const owner of after.installedOwners) {
  assert.doesNotMatch(owner, /^theme[:-]/u);
}
const { colorways } = json(join(kit, 'src/colorways/colorways.json'));
for (const [file, owner] of [
  ['colorways.json', 'colorway-shared'],
  ['palette.tokens.json', 'colorway-shared'],
  ...colorways.map((name) => [name + '.tokens.json', 'colorway:' + name]),
]) {
  const path = 'src/colorways/' + file;
  assert.deepEqual(after.files[path].owners, [owner], path);
  assert.equal(after.files[path].source, path);
}

// Include untracked files, project settings, package manifests and both locks.
function snapshot(directory = '.', files = new Map()) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) snapshot(path, files);
    else files.set(path, hash(path));
  }
  return files;
}

// Include the generated output for the project's custom mapping.
execFileSync('npm', ['run', 'tokens:build'], { stdio: 'inherit' });
assert.ok(json('src/base/tokens/tokens.json').colorways['project-sky']);
assert.deepEqual(json(lockPath), after, 'Token generation must keep the lock');
const upgraded = snapshot();
install();
const repeated = snapshot();
assert.deepEqual([...repeated.keys()].sort(), [...upgraded.keys()].sort());
for (const [path, digest] of upgraded) {
  assert.equal(repeated.get(path), digest, 'Second install changed ' + path);
}
console.log(
  `Verified ${Object.keys(after.files).length} lock entries, edits, colorway migration, restoration and repeat install.`,
);
