/** @file Expand source paths from the manifest and check installed extra owners. */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, normalize, relative } from 'node:path';

export function manifestFiles(root, { files = [], directories = [] }) {
  const result = new Map();
  for (const { path, destinationPath = path } of files) {
    assert.ok(statSync(join(root, path)).isFile(), path);
    result.set(normalize(path), normalize(destinationPath));
  }
  for (const { path, destinationPath = path } of directories) {
    const folder = join(root, path);
    for (const entry of readdirSync(folder, {
      recursive: true,
      withFileTypes: true,
    })) {
      if (!entry.isFile()) continue;
      const file = join(relative(folder, entry.parentPath), entry.name);
      result.set(join(path, file), join(destinationPath, file));
    }
  }
  return result;
}

export function verifyExtras(kit, variant, lock, selection) {
  const choices = new Set(selection.split(',').map((name) => name.trim()));
  const selected = variant.extras.items.filter(
    ({ name, group }) =>
      choices.has('all') || choices.has(group) || choices.has(name),
  );
  for (const choice of choices) {
    if (!choice || choice === 'all' || choice === 'none') continue;
    assert.ok(
      selected.some(({ name, group }) => choice === name || choice === group),
      'Unknown extra or group: ' + choice,
    );
  }
  assert.deepEqual(
    new Set(lock.installedOwners.filter((owner) => owner.startsWith('extra:'))),
    new Set(selected.map(({ name }) => 'extra:' + name)),
  );

  // Collect all owners first. A shared file stays until its last owner leaves.
  const assets = new Map();
  for (const item of variant.extras.items) {
    for (const [source, path] of manifestFiles(kit, item)) {
      if (!assets.has(path)) assets.set(path, { source, owners: [] });
      const expected = assets.get(path);
      assert.equal(expected.source, source, path);
      if (selected.includes(item)) expected.owners.push('extra:' + item.name);
    }
  }
  const installed = new Set();
  for (const [path, { source, owners }] of assets) {
    if (!owners.length) {
      assert.ok(!existsSync(path), 'Unselected extra file: ' + path);
      assert.ok(!lock.files[path], 'Unselected extra in lock: ' + path);
      continue;
    }
    assert.ok(statSync(path).isFile(), path);
    assert.equal(lock.files[path]?.source, source, path);
    assert.deepEqual(lock.files[path].owners, owners.sort(), path);
    installed.add(path);
  }
  console.log(
    'Verified extra files and owners for ' + (selection || 'no extras'),
  );
  return { selected, installed };
}
