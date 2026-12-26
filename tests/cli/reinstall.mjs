/**
 * @file Exercise both reinstall paths in a disposable default Drupal install.
 */

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs';

const cli = (...args) => execFileSync('emulsify', args, { stdio: 'inherit' });
const readLock = () => JSON.parse(readFileSync('emulsify.lock.json', 'utf8'));
const baseline = readLock();
assert.equal(baseline.repository, process.env.GITHUB_WORKSPACE);
assert.equal(
  JSON.parse(readFileSync('project.emulsify.json', 'utf8')).project.machineName,
  'emulsify_drupal_starter',
);
const twig = 'src/components/cta/cta.twig';
const original = readFileSync(twig);
const missing = 'src/colorways/sea-salt.tokens.json';
const mapping = readFileSync(missing);
const edits = new Map([
  ...['cast-iron', 'palette'].map((name) => {
    const path = `src/colorways/${name}.tokens.json`;
    const data = JSON.parse(readFileSync(path, 'utf8'));
    const token =
      name === 'palette' ? data.palette.brand['100'] : data.light.body;
    token.$description = 'Edited by the project.';
    return [path, JSON.stringify(data, null, 2) + '\n'];
  }),
  ['src/components/cta/skins/air/_cta-skin.scss', '// Project CTA\n'],
  ['src/base/_config.scss', '$layers: false !default;\n'],
]);

// The lock must retain the installed hashes, including for files we edit.
for (const path of [twig, missing, ...edits.keys()]) {
  const hash = createHash('sha256').update(readFileSync(path)).digest('hex');
  assert.equal(baseline.files[path].sha256, hash, path);
}
for (const [path, contents] of edits) writeFileSync(path, contents);

const custom = 'src/colorways/project-sky.tokens.json';
writeFileSync(custom, mapping, { flag: 'wx' });

function verifyReinstall() {
  assert.deepEqual(
    readFileSync(missing),
    mapping,
    'Restore the missing colorway',
  );
  assert.deepEqual(
    readFileSync(custom),
    mapping,
    'Keep the project’s custom colorway',
  );
  assert.deepEqual(
    readFileSync(twig),
    original,
    'Restore CTA with rewritten IDs',
  );
  for (const [path, contents] of edits) {
    assert.equal(readFileSync(path, 'utf8'), contents, path);
  }
  assert.deepEqual(
    readLock(),
    baseline,
    'Reinstall must preserve the installed hashes and owners',
  );
}

unlinkSync(twig);
cli('component', 'install', 'cta', '--force');
verifyReinstall();

unlinkSync(twig);
unlinkSync(missing);
cli('system', 'detach', '--yes');
cli(
  'system',
  'install',
  '--repository',
  baseline.repository,
  '--checkout',
  baseline.checkout,
  '--all',
  '--yes',
);
verifyReinstall();
console.log(
  'Reinstalls preserved edits, the custom colorway and lock, and restored CTA Twig and Sea Salt.',
);
