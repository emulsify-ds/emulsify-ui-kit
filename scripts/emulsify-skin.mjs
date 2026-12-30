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
import { tmpdir } from 'node:os';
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
import { readSkinTokens } from '../src/tokens/read-skin-tokens.mjs';
import { exportSkinTokens, validateSkinFile } from '../src/util/skin-file.js';
import { skinPackageRules } from '../src/util/skin-settings-file.js';

const root = realpathSync(new URL('../', import.meta.url));
const projectFile = join(root, 'project.emulsify.json');
const slug = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/u;
const stylesheet = /\.(?:scss|sass|css)$/u;
const slotPartial = /^_.+-skin\.scss$/u;
const slotForward = /^@forward\s+['"]emulsify-skin:([\w/-]+)['"];\s*$/mu;
const tokenSlot = 'base/tokens-skin';
const usage = `Usage: node scripts/emulsify-skin.mjs <command>
  list
  new <name> [--extends <skin> | --copy <skin>] [--label <text>]
  new --from <name>.skin.json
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

function files(directory, skip) {
  if (!checked(directory, 'isDirectory')) return [];
  return readdirSync(directory)
    .sort()
    .flatMap((name) => {
      const path = join(directory, name);
      if (skip?.(path)) return [];
      const stat = checked(path);
      if (stat.isDirectory()) return files(path, skip);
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
    skins.set(name, {
      directory: path,
      sources: [path],
      data,
      label: data.label ?? name,
    });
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

function readSlots(directory, excluded, folders) {
  return files(directory, (path) => {
    if (excluded?.has(path)) return true;
    if (basename(path) !== 'skins') return false;
    folders?.add(path);
    return true;
  })
    .filter((path) => slotPartial.test(basename(path)))
    .map((path) => {
      const name = slotForward.exec(readFileSync(path, 'utf8'))?.[1];
      if (!name) throw new Error(`Invalid skin slot: ${relative(root, path)}.`);
      return { name, directory: dirname(path) };
    });
}

// Discover actual skin directories even if the last slot was removed.
function installedSlots(structure, skins) {
  const folders = new Set();
  const slots = Object.values(structure).flatMap((directory) =>
    readSlots(directory, undefined, folders),
  );
  const slotDirectories = new Set(slots.map(({ directory }) => directory));
  for (const folder of folders) {
    checked(folder, 'isDirectory');
    for (const name of readdirSync(folder)) {
      const path = join(folder, name);
      if (!checked(path).isDirectory()) continue;
      const skin = skins.get(name);
      if (!skin)
        throw new Error(`No installed skin for ${relative(root, path)}.`);
      if (!slotDirectories.has(dirname(folder)))
        throw new Error(
          `Skin folder has no matching slot: ${relative(root, path)}.`,
        );
      skin.sources.push(path);
    }
  }
  return slots;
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

function beside(slot, name) {
  return join(slot.directory, 'skins', name);
}

function packageFolder(slot, skin) {
  return dirname(resolveInside(skin.directory, slot.name));
}

function findModule(skin, slot) {
  const file = basename(slot.name);
  const matches = [
    ...moduleFiles(join(beside(slot, skin.data.name), file)),
    ...moduleFiles(resolveInside(skin.directory, slot.name)),
  ];
  if (matches.length > 1)
    throw new Error(
      `Ambiguous skin module for "${slot.name}": ${matches.map((path) => relative(root, path)).join(' and ')}.`,
    );
  return matches[0];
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

function rebaseSkinLoads(contents, from, to, relocate = (path) => path) {
  return contents.replace(styleLoad, (original, statement, quote, target) => {
    if (/[:\\]/u.test(target) || isAbsolute(target)) return original;
    const source = resolve(dirname(from), target);
    // Leave Sass load-path imports alone. A copy targets its own helpers,
    // while an override can still reach a helper provided by a parent.
    if (!isInside(root, source) || !moduleFiles(source).length) return original;
    const moved = relocate(source);
    const destination = resolve(dirname(to), target);
    if (
      moved === destination ||
      (source === moved &&
        isInside(root, destination) &&
        moduleFiles(destination).length)
    )
      return original;
    const rebased = relative(dirname(to), moved).split(sep).join('/');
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

// Move package modules and their local helpers beside the installed slots.
// Keep package-level Sass libraries and token sources in the new package.
function copySkin(source, target, label, slots) {
  const moves = new Map([[source.directory, target]]);
  const modules = new Set();
  let tokens;
  for (const slot of slots) {
    const folder = beside(slot, basename(target));
    moves.set(packageFolder(slot, source), folder);
    moves.set(beside(slot, source.data.name), folder);
    const module = findModule(source, slot);
    if (slot.name === tokenSlot) tokens = module;
    else if (module) modules.add(module);
  }
  function relocate(path) {
    let parent = path;
    while (parent !== root && !moves.has(parent)) parent = dirname(parent);
    return moves.has(parent)
      ? join(moves.get(parent), relative(parent, path))
      : path;
  }

  const copies = new Map();
  for (const path of source.sources.flatMap((folder) => files(folder))) {
    if (path === join(source.directory, 'skin.json') || path === tokens)
      continue;
    const destination = relocate(path);
    if (destination === path || copies.has(destination))
      throw new Error(
        `Cannot copy ${relative(root, path)} to ${relative(root, destination)}.`,
      );
    let contents = readFileSync(path);
    if (stylesheet.test(path)) {
      contents = rebaseSkinLoads(
        contents.toString('utf8'),
        path,
        destination,
        relocate,
      );
      if (modules.has(path)) contents = withSkinComment(path, contents, label);
    }
    copies.set(destination, contents);
  }
  return [...copies].map(([path, contents]) => write(path, contents));
}

async function downloadOptions(path, context) {
  let data;
  try {
    data = JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    throw new Error(`Cannot read ${path}. ${error.message}`);
  }
  const {
    name,
    label,
    extends: parent,
    tokens,
    settings,
  } = validateSkinFile(data, context);
  const reference = context.tokens.reference.filter(
    (token) => token.tier === 'skin',
  );
  // A DTCG alias such as Classic's radius.xl follows radius.lg at build time.
  // In the preview the two CSS properties are independent. Preserve the old
  // value of an untouched alias unless the built CSS uses a live var() too.
  const { resolved } = await readSkinTokens();
  const source = resolved.get(parent);
  const changed = new Set(
    reference
      .filter((token) => Object.hasOwn(tokens, token.name))
      .map((token) => `{${token.path.join('.')}}`),
  );
  const overrides = { ...tokens };
  for (const {
    name: property,
    path: [group, key],
    value,
  } of reference) {
    if (group === 'motion' || property === '--ff-body-role') continue;
    if (changed.has(source[group][key].$value))
      overrides[property] ??= String(value[parent]);
  }
  return {
    name,
    label,
    extends: parent,
    settings,
    tokenFile: exportSkinTokens(overrides, reference),
  };
}

function addSkin(directory, skins, name, options, buildTokens, slots, dryRun) {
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
    settings: copiedSettings,
  } = copy ? inherited.data : {};
  const data = {
    name,
    label,
    description,
    extends: parent ?? inheritedParent,
    assets: assets ?? [],
    hooks: hooks ?? [],
    settings: options.settings ?? copiedSettings,
  };
  const folders = new Set(slots.map((slot) => beside(slot, name)));
  // The token build refreshes every installed skin, including the parent.
  const tokens = slots.find((slot) => slot.name === tokenSlot);
  if (tokens) {
    for (const skin of skins.values()) findModule(skin, tokens);
  }
  for (const folder of folders) {
    if (checked(folder))
      throw new Error(`Skin folder already exists: ${relative(root, folder)}.`);
  }
  const plan = [
    action('Create', target, () =>
      mkdirSync(join(target, 'tokens'), { recursive: true }),
    ),
    write(join(target, 'skin.json'), json(data)),
    ...(options.tokenFile
      ? [write(join(target, 'tokens', 'skin.tokens.json'), options.tokenFile)]
      : []),
    ...(copy ? copySkin(inherited, target, label, slots) : []),
  ];
  if (dryRun) {
    showChanges(plan, true);
    if (options.tokenFile) {
      if (tokens)
        console.log(
          `Would generate ${relative(root, join(beside(tokens, name), '_tokens-skin.scss'))}.`,
        );
      console.log('Would run tokens:build and skin:check.');
    }
    return;
  }
  const build = () =>
    execFileSync(process.execPath, [buildTokens], {
      cwd: root,
      stdio: 'inherit',
    });
  let built = false;
  try {
    showChanges(plan, false);
    build();
    built = true;
    if (options.tokenFile)
      execFileSync(process.execPath, [import.meta.filename, 'check'], {
        cwd: root,
        stdio: 'inherit',
      });
  } catch (error) {
    for (const path of [target, ...folders])
      rmSync(path, { recursive: true, force: true });
    if (built) build();
    throw error;
  }
}

function changeModules(command, names, options, structure, skins, active) {
  const selected = options.skin ?? active;
  if (selected === 'none')
    throw new Error('Choose an installed skin with --skin or skin:use.');
  const [skin, ...parents] = skinChain(skins, selected);
  return namedSlots(structure, names, options.base).flatMap((slot) => {
    const { name, title } = slot;
    if (name === tokenSlot) return [];
    const own = findModule(skin, slot);
    const folder = beside(slot, selected);
    if (command === 'clear') {
      const legacy = own && isInside(skin.directory, own);
      const path =
        own && !legacy ? own : join(folder, `_${basename(name)}.scss`);
      const contents = emptyModule(path, skin.label, title);
      if (!legacy && own && readFileSync(own, 'utf8') === contents) return [];
      const plan = [write(path, contents)];
      if (legacy) plan.push(action('Remove', own, () => rmSync(own)));
      return plan;
    }
    if (own) return [];
    for (const parent of parents) {
      const original = findModule(parent, slot);
      if (!original) continue;
      const from = isInside(parent.directory, original)
        ? packageFolder(slot, parent)
        : beside(slot, parent.data.name);
      const destination = resolveInside(folder, relative(from, original));
      const contents = rebaseSkinLoads(
        readFileSync(original, 'utf8'),
        original,
        destination,
      );
      return [
        write(
          destination,
          withSkinComment(destination, contents, skin.label, title),
        ),
      ];
    }
    return [];
  });
}

function removeSkin(name, skins, active, configured, structure) {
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

  installedSlots(structure, skins);
  const otherAssets = [...skins.values()]
    .filter((other) => other !== skin)
    .flatMap(assetPaths);
  if (
    otherAssets.some((path) =>
      skin.sources.some((folder) => isInside(folder, path)),
    )
  ) {
    throw new Error(`Another skin lists an asset inside ${name}'s package.`);
  }
  const assets = assetPaths(skin)
    .filter((path) => !skin.sources.some((folder) => isInside(folder, path)))
    .filter(
      (path) =>
        !otherAssets.some(
          (other) => isInside(path, other) || isInside(other, path),
        ),
    )
    .filter((path) => checked(path, 'isDirectory'));

  // Validate the full plan before starting a destructive operation.
  const protectedPaths = [
    join(root, '.git'),
    dirname(skin.directory),
    join(root, 'scripts'),
    ...Object.values(structure),
  ];
  for (const path of assets) {
    if (
      protectedPaths.some(
        (source) => isInside(path, source) || isInside(source, path),
      )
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
  return [...assets, ...skin.sources].map(remove);
}

function skinContext(skins, structure, buildTokens) {
  const index = join(structure.base, 'tokens', 'tokens.json');
  let tokens;
  if (checked(index, 'isFile')) {
    tokens = readJson(index);
  } else {
    // A new install may have no generated files yet. Even a dry run should
    // validate the file without writing to the working tree.
    const temp = mkdtempSync(join(tmpdir(), 'emulsify-skin-'));
    try {
      execFileSync(process.execPath, [buildTokens, '--out', temp], {
        cwd: root,
      });
      tokens = JSON.parse(readFileSync(join(temp, 'tokens.json'), 'utf8'));
    } finally {
      rmSync(temp, { recursive: true, force: true });
    }
  }
  tokens.skins = Object.fromEntries(
    [...skins].map(([name, skin]) => [name, skin.data]),
  );
  return {
    tokens,
    components: readJson(join(structure.components, 'components.json'), true),
  };
}

function checkSkins(skins, structure, buildTokens) {
  const slots = installedSlots(structure, skins);
  let context;
  for (const skin of skins.values()) {
    skinChain(skins, skin.data.name);
    if (skin.data.settings !== undefined) {
      context ??= skinContext(skins, structure, buildTokens);
      try {
        skinPackageRules(skin.data.settings, context);
      } catch (error) {
        throw new Error(
          `Invalid settings in ${skin.data.name}/skin.json. ${error.message}`,
        );
      }
    }
    for (const path of assetPaths(skin)) {
      if (!checked(path, 'isDirectory'))
        throw new Error(
          `Missing asset for "${skin.data.name}": ${relative(root, path)}.`,
        );
    }
    const modules = new Set(
      slots.map((slot) => findModule(skin, slot)).filter(Boolean),
    );
    for (const path of skin.sources
      .flatMap((folder) => files(folder))
      .filter((file) => stylesheet.test(file))) {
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

async function run() {
  const {
    values: { help, 'dry-run': dryRun, ...options },
    positionals: [command, ...names],
  } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: 'boolean' },
      'dry-run': { type: 'boolean' },
      extends: { type: 'string' },
      from: { type: 'string' },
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
    new: ['extends', 'copy', 'label', 'from'],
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
    (command === 'use' && names.length !== 1) ||
    (command === 'new' &&
      (options.from === undefined
        ? names.length !== 1
        : names.length || Object.keys(options).length !== 1)) ||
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
  const buildTokens = join(sourceRoot, 'tokens', 'build-tokens.mjs');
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
    case 'new': {
      const structure = structurePaths(config, sourceRoot);
      const skin =
        options.from === undefined
          ? options
          : await downloadOptions(
              options.from,
              skinContext(skins, structure, buildTokens),
            );
      addSkin(
        directory,
        skins,
        skin.name ?? names[0],
        skin,
        buildTokens,
        installedSlots(structure, skins),
        dryRun,
      );
      return;
    }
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
      showChanges(
        removeSkin(
          names[0],
          skins,
          active.name,
          configured,
          structurePaths(config, sourceRoot),
        ),
        dryRun,
      );
      return;
    }
    case 'check':
      skinChain(skins, active.name);
      checkSkins(skins, structurePaths(config, sourceRoot), buildTokens);
      return;
    default:
      throw new Error(usage);
  }
}

try {
  await run();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
