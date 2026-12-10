/**
 * @file Removes the shipped Emulsify skins from the kit or an installed theme.
 */

import {
  globSync,
  lstatSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';

const header = '// emulsify-skin:';
const knownRoots = {
  components: 'src/components',
  layout: 'src/layout',
  base: 'src/base',
  assets: 'assets',
};
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

function resolveInside(root, name) {
  const target = resolve(root, name);
  const fromRoot = relative(root, target);
  if (
    isAbsolute(fromRoot) ||
    fromRoot === '..' ||
    fromRoot.startsWith(`..${sep}`)
  ) {
    throw new Error(`Path ${JSON.stringify(name)} leaves ${root}.`);
  }
  return target;
}

function existingPath(path, type) {
  const entry = lstatSync(path, { throwIfNoEntry: false });
  if (!entry) return;
  if (!entry[type]() || realpathSync(path) !== path) {
    throw new Error(`Refusing to change an unexpected path: ${path}.`);
  }
  return entry;
}

function readSkins({ directory, title }, componentDirectories) {
  if (!existingPath(directory, 'isDirectory')) return [];
  return globSync('**/_*-skin.scss', {
    cwd: directory,
    exclude: (path) => componentDirectories.has(resolve(directory, path)),
  })
    .sort()
    .flatMap((path) => {
      const file = resolveInside(directory, path);
      const entry = existingPath(file, 'isFile');
      if (!entry || !readFileSync(file, 'utf8').startsWith(header)) return [];
      return [{ file, title, mode: entry.mode }];
    });
}

function replaceSkin({ file, title, mode }) {
  // Rename a sibling file so the partial stays intact if a write fails.
  const scratch = mkdtempSync(join(dirname(file), '.emulsify-skin-'));
  const empty = join(scratch, 'empty.scss');
  try {
    writeFileSync(
      empty,
      `// Skin for ${title}. Find its classes, data attributes and hooks in the Styling API on its Docs page.\n`,
      { mode },
    );
    renameSync(empty, file);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

function run() {
  const {
    values: { 'dry-run': dryRun, global, help },
    positionals: [command, ...names],
  } = parseArgs({
    allowPositionals: true,
    options: {
      'dry-run': { type: 'boolean' },
      global: { type: 'boolean' },
      help: { type: 'boolean' },
    },
  });
  const usage =
    'Usage: node scripts/emulsify-skin.mjs remove [names… | --global] [--dry-run]';
  if (help) {
    console.log(usage);
    return;
  }
  if (command !== 'remove' || (global && names.length)) {
    throw new Error(usage);
  }

  const root = realpathSync(new URL('../', import.meta.url));
  const { variant } = readJson(join(root, 'project.emulsify.json'));
  const configured = new Map(
    (variant?.structureImplementations ?? []).map(({ name, directory }) => [
      name,
      directory,
    ]),
  );
  const structure = (key) =>
    resolveInside(root, configured.get(key) ?? knownRoots[key]);
  const targets = [];
  const full = !global && !names.length;
  const componentDirectories = new Set();

  if (!global) {
    const { components, layouts } = readJson(
      join(structure('components'), 'components.json'),
    );
    const byName = new Map();
    for (const [key, entries] of [
      ['components', components],
      ['layout', layouts],
    ]) {
      const prefix = `${knownRoots[key]}/`;
      const scope = structure(key);
      for (const { name, title, path } of entries) {
        if (!path.startsWith(prefix)) {
          throw new Error(`Unexpected component index path: ${path}.`);
        }
        const directory = resolveInside(scope, path.slice(prefix.length));
        if (directory === scope) {
          throw new Error(`Unexpected component index path: ${path}.`);
        }
        byName.set(name, { directory, title });
        componentDirectories.add(directory);
      }
    }
    for (const name of new Set(names.length ? names : byName.keys())) {
      const target = byName.get(name);
      if (!target) throw new Error(`Unknown component or layout: ${name}.`);
      targets.push(target);
    }
  }

  if (full || global) {
    targets.push({ directory: structure('base'), title: 'Base' });
  }

  // Resolve and check the whole plan before changing the first file.
  const skins = targets.flatMap((target) =>
    readSkins(target, componentDirectories),
  );
  const assets = full
    ? ['fonts', 'textures']
        .map((name) => join(structure('assets'), name))
        .filter((path) => existingPath(path, 'isDirectory'))
    : [];
  for (const skin of skins) {
    if (!dryRun) replaceSkin(skin);
    console.log(
      `${dryRun ? 'Would replace' : 'Replaced'} ${relative(root, skin.file)}`,
    );
  }
  for (const path of assets) {
    if (!dryRun) rmSync(path, { recursive: true, force: true });
    console.log(
      `${dryRun ? 'Would remove' : 'Removed'} ${relative(root, path)}`,
    );
  }
  if (!skins.length && !assets.length) {
    console.log('No Emulsify skins or design assets to remove.');
  }
}

try {
  run();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
