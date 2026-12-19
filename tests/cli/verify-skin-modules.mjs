/**
 * @file Check modules beside installed slots after a fresh install, add or removal.
 * Run from the starter root with the expected skin names, or none.
 */

import assert from 'node:assert/strict';
import { existsSync, globSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const kit = process.env.GITHUB_WORKSPACE;
const skins = process.argv.slice(2).filter((name) => name !== 'none');
const lock = JSON.parse(readFileSync('emulsify.lock.json', 'utf8'));
const roots = 'src/{base,components,layout}';
const folders = new Map();
for (const slot of globSync(`${roots}/**/_*-skin.scss`, {
  cwd: kit,
  exclude: ['**/skins/**'],
})) {
  if (process.env.STARTER_ESSENTIALS === 'true' && !existsSync(slot)) continue;
  assert.ok(lock.files[slot], slot);
  for (const skin of skins) {
    const owners = lock.files[slot].owners.map(
      (owner) => `skin-module:${skin}:${owner}`,
    );
    folders.set(join(dirname(slot), 'skins', skin), owners);
  }
}
// Count directories too. A single-skin install or removal must not leave
// another skin's folders, even under a nested component such as Form Input.
assert.deepEqual(
  globSync(`${roots}/**/skins/*`).sort(),
  [...folders.keys()].sort(),
);
const modules = new Set();
for (const [folder, owners] of folders) {
  const files = readdirSync(join(kit, folder)).sort();
  assert.deepEqual(readdirSync(folder).sort(), files, folder);
  for (const name of files) {
    const path = join(folder, name);
    modules.add(path);
    assert.ok(readFileSync(path).equals(readFileSync(join(kit, path))), path);
    assert.deepEqual(lock.files[path].owners, owners, path);
    assert.equal(lock.files[path].source, path);
  }
}
assert.deepEqual(
  new Set(
    Object.keys(lock.files).filter(
      (path) => path.includes('/skins/') && !path.startsWith('src/skins/'),
    ),
  ),
  modules,
);
console.log(`Verified ${modules.size} modules beside installed slots.`);
