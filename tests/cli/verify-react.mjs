/**
 * @file Verify React extras in a disposable, already built CMS starter.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { globSync, mkdtempSync, readFileSync, renameSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { verifyExtras } from './extra-files.mjs';

const {
  GITHUB_WORKSPACE: kit,
  STARTER_PLATFORM: platform,
  STARTER_EXTRAS: extras = '',
} = process.env;
const { variants } = JSON.parse(
  readFileSync(join(kit, 'system.emulsify.json'), 'utf8'),
);
const variant = variants.find(({ platform: platforms }) =>
  platforms.split('||').some((name) => name.trim() === platform),
);
const lock = () => readFileSync('emulsify.lock.json', 'utf8');
const cli = (action) =>
  execFileSync('emulsify', ['extra', action, 'react'], { stdio: 'inherit' });
const directories = platform === 'drupal' ? ['components', 'dist'] : ['dist'];
const original = lock();
assert.deepEqual(globSync('src/**/*.jsx'), []);

// Start clean so a stale file cannot conceal a missing build output.
const baseline = mkdtempSync(
  join(process.env.RUNNER_TEMP ?? tmpdir(), 'before-react-'),
);
for (const directory of directories)
  renameSync(directory, join(baseline, directory));

cli('add');
verifyExtras(kit, variant, JSON.parse(lock()), [extras, 'react'].join(','));
execFileSync('npm', ['run', 'build'], { stdio: 'inherit' });
// The mirror records start and finish timestamps outside deployed assets.
for (const directory of directories) {
  execFileSync(
    'diff',
    [
      '-r',
      '-x',
      '.emulsify-mirror-state.json',
      join(baseline, directory),
      directory,
    ],
    { stdio: 'inherit' },
  );
}

cli('remove');
assert.equal(lock(), original);
verifyExtras(kit, variant, JSON.parse(lock()), extras);
assert.deepEqual(globSync('src/**/*.jsx'), []);
