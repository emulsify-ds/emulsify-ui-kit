/**
 * @file Manages skin packages in the kit and installed projects.
 */

import { execFileSync } from 'node:child_process';
import {
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import {
  basename,
  dirname,
  extname,
  isAbsolute,
  join,
  relative,
  resolve,
  sep,
} from 'node:path';
import { parseArgs } from 'node:util';

const root = realpathSync(new URL('../', import.meta.url));
const projectFile = join(root, 'project.emulsify.json');
const slug = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/u;
const stylesheet = /\.(?:scss|sass|css)$/u;
const slotPartial = /^_.+-skin\.scss$/u;
const slotForward = /^@forward\s+['"]emulsify-skin:([\w/-]+)['"];\s*$/mu;
const tokenSlot = 'base/tokens-skin';
const tokenModule = join('base', '_tokens-skin.scss');
const usage = `Usage: node scripts/emulsify-skin.mjs <command>
  list
  new <name> [--extends <skin> | --copy <skin>] [--label <text>]
  use <name|none>
  override <component…> [--base] [--skin <name>]
  clear <component…> [--base] [--skin <name>]
  remove <skin>
  check
Add --dry-run to preview a change.`;
const removalHelp =
  'Use skin:remove <skin> to remove a package. Use skin:clear for components or skin:use none to turn off the skin.';

function isInside(base, path) {
  const child = relative(base, path);
  return child !== '..' && !child.startsWith(`..${sep}`) && !isAbsolute(child);
}

function resolveInside(base, name) {
  const path = resolve(base, name);
  if (!isInside(base, path) || path === base)
    throw new Error(
      `Path ${JSON.stringify(name)} leaves ${relative(root, base) || 'the project'}.`,
    );
  return path;
}

function checked(path, type) {
  if (!isInside(root, path))
    throw new Error(`Path leaves the project: ${path}.`);
  const stat = lstatSync(path, { throwIfNoEntry: false });
  if (!stat && path !== root) checked(dirname(path), 'isDirectory');
  if (
    stat &&
    (stat.isSymbolicLink() ||
      (type && !stat[type]()) ||
      realpathSync(path) !== path)
  ) {
    throw new Error(
      `Refusing to change an unexpected path: ${relative(root, path)}.`,
    );
  }
  return stat;
}

function readJson(path, optional = false) {
  if (!checked(path, 'isFile') && optional) return {};
  try {
    const data = JSON.parse(readFileSync(path, 'utf8'));
    if (!data || typeof data !== 'object' || Array.isArray(data))
      throw new Error('Expected a JSON object.');
    return data;
  } catch (error) {
    throw new Error(`Cannot read ${relative(root, path)}. ${error.message}`);
  }
}

const json = (data) => `${JSON.stringify(data, null, 2)}\n`;

function assertName(name) {
  if (!slug.test(name ?? '') || name === 'none')
    throw new Error(`Invalid skin name: ${JSON.stringify(name)}.`);
}

function files(directory, excluded = new Set()) {
  if (!checked(directory, 'isDirectory')) return [];
  return readdirSync(directory)
    .sort()
    .flatMap((name) => {
      const path = join(directory, name);
      if (excluded.has(path)) return [];
      const stat = checked(path);
      if (stat.isDirectory()) return files(path, excluded);
      if (!stat.isFile())
        throw new Error(`Unexpected path: ${relative(root, path)}.`);
      return [path];
    });
}

function readSkins(directory) {
  const skins = new Map();
  if (!checked(directory, 'isDirectory')) return skins;
  for (const name of readdirSync(directory).sort()) {
    const path = join(directory, name);
    if (!checked(path).isDirectory()) continue;
    assertName(name);
    const data = readJson(join(path, 'skin.json'));
    if (
      data.name !== name ||
      (data.extends !== undefined &&
        (typeof data.extends !== 'string' ||
          !slug.test(data.extends) ||
          data.extends === 'none')) ||
      (data.label !== undefined &&
        (typeof data.label !== 'string' ||
          !data.label.trim() ||
          /[\r\n]/u.test(data.label))) ||
      (data.description !== undefined &&
        typeof data.description !== 'string') ||
      (data.assets !== undefined &&
        (!Array.isArray(data.assets) ||
          data.assets.some(
            (asset) => typeof asset !== 'string' || !asset.trim(),
          ))) ||
      (data.hooks !== undefined && !Array.isArray(data.hooks))
    ) {
      throw new Error(
        `Invalid skin metadata in ${relative(root, join(path, 'skin.json'))}.`,
      );
    }
    skins.set(name, { directory: path, data, label: data.label ?? name });
  }
  return skins;
}

function skinChain(skins, name) {
  if (name === 'none') return [];
  const chain = [];
  const seen = new Set();
  for (let current = name; current !== undefined;) {
    const skin = skins.get(current);
    if (!skin)
      throw new Error(
        `Unknown skin "${current}". Installed skins: ${[...skins.keys()].join(', ') || '(none)'}.`,
      );
    if (seen.has(current))
      throw new Error(
        `Skin inheritance cycle: ${[...seen, current].join(' → ')}.`,
      );
    seen.add(current);
    chain.push(skin);
    current = skin.data.extends;
  }
  return chain;
}

function selection(
  config,
  settings,
  skins,
  environment = process.env.EMULSIFY_SKIN,
) {
  for (const [source, name] of [
    ['EMULSIFY_SKIN', environment],
    ['system.skin', config.system?.skin],
    ['skins.json', settings.default],
  ]) {
    if (typeof name === 'string' && name.trim())
      return { name: name.trim(), source };
  }
  if (skins.size === 1)
    return { name: skins.keys().next().value, source: 'only installed skin' };
  return { name: 'none', source: 'no default skin' };
}

function structurePaths(config, sourceRoot) {
  const names = ['base', 'components', 'layout'];
  const configured = new Map(
    (config.variant?.structureImplementations ?? []).map(
      ({ name, directory }) => [name, directory],
    ),
  );
  return Object.fromEntries(
    names.map((name) => [
      name,
      resolveInside(root, configured.get(name) ?? join(sourceRoot, name)),
    ]),
  );
}

function namedSlots(structure, names, includeBase) {
  const file = join(structure.components, 'components.json');
  const components = new Map();
  if (names.length) {
    const index = readJson(file);
    for (const [kind, entries] of [
      ['components', index.components ?? []],
      ['layout', index.layouts ?? []],
    ]) {
      for (const { name, title, path } of entries) {
        const prefix = `src/${kind}/`;
        if (typeof path !== 'string' || !path.startsWith(prefix))
          throw new Error(`Unexpected component index path: ${path}.`);
        components.set(name, {
          title,
          directory: resolveInside(structure[kind], path.slice(prefix.length)),
        });
      }
    }
  }
  const excluded = new Set(
    [...components.values()].map(({ directory }) => directory),
  );
  const targets = [...new Set(names)].map((name) => {
    const target = components.get(name);
    if (!target) throw new Error(`Unknown component or layout: ${name}.`);
    return target;
  });
  if (includeBase) targets.push({ title: 'Base', directory: structure.base });
  return targets.flatMap(({ directory, title }) => {
    const slots = readSlots(directory, excluded);
    if (!slots.length) throw new Error(`No skin slots installed for ${title}.`);
    return slots.map((slot) => ({ ...slot, title }));
  });
}

function readSlots(directory, excluded) {
  return files(directory, excluded)
    .filter((path) => slotPartial.test(basename(path)))
    .map((path) => {
      const name = slotForward.exec(readFileSync(path, 'utf8'))?.[1];
      if (!name) throw new Error(`Invalid skin slot: ${relative(root, path)}.`);
      return { name };
    });
}

function moduleFiles(path) {
  const candidates = (stem, extension) =>
    [
      stem + extension,
      join(dirname(stem), '_' + basename(stem) + extension),
    ].filter((file) => checked(file, 'isFile'));

  function styles(stem) {
    const sass = ['.sass', '.scss'].flatMap((extension) =>
      candidates(stem, extension),
    );
    return sass.length ? sass : candidates(stem, '.css');
  }

  const extension = extname(path);
  if (stylesheet.test(extension))
    return candidates(path.slice(0, -extension.length), extension);
  const direct = styles(path);
  return direct.length ? direct : styles(join(path, 'index'));
}

function findModule(directory, name) {
  const matches = moduleFiles(resolveInside(directory, name));
  if (matches.length > 1)
    throw new Error(
      `Ambiguous skin module for "${name}" in ${relative(root, directory)}.`,
    );
  return matches[0];
}

function canonicalModule(directory, name) {
  const path = resolveInside(directory, name);
  return join(dirname(path), `_${basename(path)}.scss`);
}

function assetPaths(skin) {
  return [
    ...new Set(
      (skin.data.assets ?? []).map((asset) => resolveInside(root, asset)),
    ),
  ];
}

const styleLoad =
  /(@(?:use|forward|import)\s+|(?:\bmeta\.)?load-css\(\s*)(['"])([^'"]+)\2/gu;

function rebaseSkinLoads(contents, from, to, sourceSkin) {
  return contents.replace(styleLoad, (original, statement, quote, target) => {
    if (/[:\\]/u.test(target) || isAbsolute(target)) return original;
    const source = resolve(dirname(from), target);
    const destination = resolve(dirname(to), target);
    // Shared Sass stays at the same relative depth. Preserve a missing
    // package-local helper by loading it from the inherited module's skin.
    if (
      !isInside(sourceSkin, source) ||
      !moduleFiles(source).length ||
      moduleFiles(destination).length
    ) {
      return original;
    }
    const rebased = relative(dirname(to), source).split(sep).join('/');
    return `${statement}${quote}${rebased}${quote}`;
  });
}

function titleFromFilename(path) {
  const name = basename(path).replace(/^_|-skin\.[^.]+$/gu, '');
  return name
    .split('-')
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ');
}

function emptyModule(path, label, title) {
  const contents = `${label} skin for ${title}. This slot emits no styles.`;
  return extname(path) === '.css' ? `/* ${contents} */\n` : `// ${contents}\n`;
}

function withSkinComment(path, contents, skin, title) {
  const formerHeader =
    /^(?:\/\/ |\/\* )(?:Add the skin styles for (.+?) here\.|(?:.+? (?:skin for|styles) )(.+?)\.(?: This slot emits no styles\.)?)(?: \*\/)?\r?\n/u.exec(
      contents,
    );
  const name =
    title ?? formerHeader?.[1] ?? formerHeader?.[2] ?? titleFromFilename(path);
  const comment = `${skin} skin for ${name}.`;
  const header =
    extname(path) === '.css' ? `/* ${comment} */` : `// ${comment}`;
  return `${header}\n${contents.slice(formerHeader?.[0].length ?? 0)}`;
}

function writeSafely(path, contents) {
  const current = checked(path, 'isFile');
  mkdirSync(dirname(path), { recursive: true });
  const scratch = mkdtempSync(join(dirname(path), '.emulsify-skin-'));
  const staged = join(scratch, basename(path));
  try {
    writeFileSync(staged, contents, { mode: current?.mode });
    renameSync(staged, path);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

function action(verb, path, apply) {
  return { verb, path, apply };
}

function write(path, contents) {
  const mode = checked(path, 'isFile') ? 'Update' : 'Create';
  return action(mode, path, () => writeSafely(path, contents));
}

function showChanges(plan, dryRun) {
  if (!plan.length) console.log('No changes needed.');
  const completed = { Create: 'Created', Update: 'Updated', Remove: 'Removed' };
  for (const { verb, path, apply } of plan) {
    if (!dryRun) apply();
    console.log(
      `${dryRun ? `Would ${verb.toLowerCase()}` : completed[verb]} ${relative(root, path)}.`,
    );
  }
}

function addSkin(directory, skins, name, options, buildTokens) {
  assertName(name);
  const target = resolveInside(directory, name);
  if (checked(target)) throw new Error(`Skin "${name}" already exists.`);
  const { copy, extends: parent, label = name } = options;
  if (!label.trim() || /[\r\n]/u.test(label))
    throw new Error('Enter a single-line skin label.');
  const source = copy ?? parent;
  const inherited =
    source === undefined ? undefined : skinChain(skins, source)[0];
  if (source !== undefined && !inherited)
    throw new Error('Choose an installed skin to copy or extend.');
  const {
    description,
    extends: inheritedParent,
    assets,
    hooks,
  } = copy ? inherited.data : {};
  const data = {
    name,
    label,
    description,
    extends: parent ?? inheritedParent,
    assets: assets ?? [],
    hooks: hooks ?? [],
  };
  const copies =
    copy === undefined
      ? []
      : files(inherited.directory)
          .filter(
            (path) =>
              !['skin.json', tokenModule].includes(
                relative(inherited.directory, path),
              ),
          )
          .map((path) => {
            const destination = relative(inherited.directory, path);
            const contents = readFileSync(path);
            return [
              destination,
              /(?:^|[\\/])_?.+-skin\.(?:scss|sass|css)$/u.test(destination)
                ? withSkinComment(path, contents.toString('utf8'), label)
                : contents,
            ];
          });
  return [
    action('Create', target, () => {
      mkdirSync(directory, { recursive: true });
      const scratch = mkdtempSync(join(directory, '.emulsify-skin-'));
      try {
        writeFileSync(join(scratch, 'skin.json'), json(data));
        mkdirSync(join(scratch, 'tokens'));
        for (const [name, contents] of copies) {
          const destination = resolveInside(scratch, name);
          mkdirSync(dirname(destination), { recursive: true });
          writeFileSync(destination, contents);
        }
        renameSync(scratch, target);
        try {
          execFileSync(process.execPath, [buildTokens], {
            cwd: root,
            stdio: 'inherit',
          });
        } catch (error) {
          rmSync(target, { recursive: true, force: true });
          throw error;
        }
      } finally {
        rmSync(scratch, { recursive: true, force: true });
      }
    }),
  ];
}

function changeModules(command, names, options, structure, skins, active) {
  const selected = options.skin ?? active;
  if (selected === 'none')
    throw new Error('Choose an installed skin with --skin or skin:use.');
  const [skin, ...parents] = skinChain(skins, selected);
  return namedSlots(structure, names, options.base).flatMap(
    ({ name, title }) => {
      if (name === tokenSlot) return [];
      const own = findModule(skin.directory, name);
      if (command === 'clear') {
        const path = own ?? canonicalModule(skin.directory, name);
        const contents = emptyModule(path, skin.label, title);
        return own && readFileSync(own, 'utf8') === contents
          ? []
          : [write(path, contents)];
      }
      if (own) return [];
      for (const parent of parents) {
        const original = findModule(parent.directory, name);
        if (!original) continue;
        const destination = resolveInside(
          skin.directory,
          relative(parent.directory, original),
        );
        const contents = rebaseSkinLoads(
          readFileSync(original, 'utf8'),
          original,
          destination,
          parent.directory,
        );
        return [
          write(
            destination,
            withSkinComment(destination, contents, skin.label, title),
          ),
        ];
      }
      return [];
    },
  );
}

function removeSkin(name, skins, active, configured) {
  const skin = skins.get(name);
  if (!skin) throw new Error(`Unknown skin "${name}". ${removalHelp}`);
  if (name === active || name === configured)
    throw new Error(
      `Skin "${name}" is the active or configured skin. Choose another with skin:use first.`,
    );
  const dependents = [...skins.values()].filter(
    ({ data }) => data.extends === name,
  );
  if (dependents.length)
    throw new Error(
      `Skin "${name}" is extended by ${dependents.map(({ data }) => data.name).join(', ')}.`,
    );

  const otherAssets = [...skins.values()]
    .filter((other) => other !== skin)
    .flatMap(assetPaths);
  if (otherAssets.some((path) => isInside(skin.directory, path))) {
    throw new Error(`Another skin lists an asset inside ${name}'s package.`);
  }
  const assets = assetPaths(skin)
    .filter((path) => !isInside(skin.directory, path))
    .filter(
      (path) =>
        !otherAssets.some(
          (other) => isInside(path, other) || isInside(other, path),
        ),
    )
    .filter((path) => checked(path, 'isDirectory'));

  // Validate the full plan before starting a destructive operation.
  for (const path of assets) {
    if (
      [
        join(root, '.git'),
        dirname(projectFile),
        dirname(skin.directory),
        join(root, 'scripts'),
      ].some((protectedPath) => isInside(path, protectedPath)) ||
      isInside(join(root, '.git'), path)
    ) {
      throw new Error(
        `Refusing to remove an unexpected asset path: ${relative(root, path)}.`,
      );
    }
  }
  const remove = (path) =>
    action('Remove', path, () =>
      rmSync(path, { recursive: true, force: true }),
    );
  return [...assets.map(remove), remove(skin.directory)];
}

function checkSkins(skins, structure) {
  const slots = Object.values(structure).flatMap((directory) =>
    readSlots(directory),
  );
  for (const skin of skins.values()) {
    skinChain(skins, skin.data.name);
    for (const path of assetPaths(skin)) {
      if (!checked(path, 'isDirectory'))
        throw new Error(
          `Missing asset for "${skin.data.name}": ${relative(root, path)}.`,
        );
    }
    const modules = new Set(
      slots.map(({ name }) => findModule(skin.directory, name)).filter(Boolean),
    );
    for (const path of files(skin.directory).filter((file) =>
      stylesheet.test(file),
    )) {
      const source = readFileSync(path, 'utf8');
      if (/['"]emulsify-skin:/u.test(source)) {
        throw new Error(
          `Only a slot can load an emulsify-skin: URL: ${relative(root, path)}.`,
        );
      }
      if (
        (/-skin\.(?:scss|sass|css)$/u.test(path) ||
          /-skin[\\/]_?index\.(?:scss|sass|css)$/u.test(path)) &&
        !modules.has(path)
      ) {
        throw new Error(
          `Skin module has no matching slot: ${relative(root, path)}.`,
        );
      }
    }
  }
  console.log(
    `Checked ${skins.size} skin package(s) against ${slots.length} slot(s).`,
  );
}

function run() {
  const {
    values: { help, 'dry-run': dryRun, ...options },
    positionals: [command, ...names],
  } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: 'boolean' },
      'dry-run': { type: 'boolean' },
      extends: { type: 'string' },
      copy: { type: 'string' },
      label: { type: 'string' },
      skin: { type: 'string' },
      base: { type: 'boolean' },
      global: { type: 'boolean' },
    },
  });
  if (help) return console.log(usage);
  if (command === 'remove' && (names.length !== 1 || options.global))
    throw new Error(removalHelp);
  const flags = {
    list: [],
    new: ['extends', 'copy', 'label'],
    use: [],
    override: ['skin', 'base'],
    clear: ['skin', 'base'],
    remove: [],
    check: [],
  };
  if (
    !Object.hasOwn(flags, command) ||
    Object.keys(options).some((flag) => !flags[command].includes(flag)) ||
    (['list', 'check'].includes(command) && (names.length || dryRun)) ||
    (['new', 'use'].includes(command) && names.length !== 1) ||
    (['override', 'clear'].includes(command) &&
      !names.length &&
      !options.base) ||
    (options.copy !== undefined && options.extends !== undefined)
  ) {
    throw new Error(usage);
  }

  const config = readJson(projectFile);
  const src = join(root, 'src');
  const sourceRoot = checked(src, 'isDirectory') ? src : root;
  const directory = join(sourceRoot, 'skins');
  const settingsFile = join(directory, 'skins.json');
  const settings = readJson(settingsFile, true);
  const skins = readSkins(directory);
  const active = selection(config, settings, skins);

  switch (command) {
    case 'list': {
      skinChain(skins, active.name);
      console.log(`Active skin: ${active.name} (${active.source}).`);
      for (const { data, label } of [...skins.values()].sort((a, b) =>
        a.label.localeCompare(b.label),
      )) {
        console.log(
          `${data.name} (${label})${data.extends ? ` extends ${data.extends}` : ''}`,
        );
      }
      return;
    }
    case 'new':
      showChanges(
        addSkin(
          directory,
          skins,
          names[0],
          options,
          join(sourceRoot, 'tokens', 'build-tokens.mjs'),
        ),
        dryRun,
      );
      return;
    case 'use': {
      const [name] = names;
      skinChain(skins, name);
      const inProject = config.system && Object.hasOwn(config.system, 'skin');
      if (inProject) config.system.skin = name;
      else settings.default = name;
      showChanges(
        [
          inProject
            ? write(projectFile, json(config))
            : write(settingsFile, json(settings)),
        ],
        dryRun,
      );
      if (!dryRun) {
        if (active.source === 'EMULSIFY_SKIN')
          console.log(
            `EMULSIFY_SKIN still selects ${active.name} for this environment.`,
          );
        console.log(
          'Restart the development build and Storybook to apply the selected skin.',
        );
      }
      return;
    }
    case 'override':
    case 'clear':
      showChanges(
        changeModules(
          command,
          names,
          options,
          structurePaths(config, sourceRoot),
          skins,
          active.name,
        ),
        dryRun,
      );
      return;
    case 'remove': {
      skinChain(skins, active.name);
      const configured = selection(config, settings, skins, '').name;
      showChanges(removeSkin(names[0], skins, active.name, configured), dryRun);
      return;
    }
    case 'check':
      skinChain(skins, active.name);
      checkSkins(skins, structurePaths(config, sourceRoot));
      return;
    default:
      throw new Error(usage);
  }
}

try {
  run();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
