/**
 * @file Adds or removes colorways in the kit or an installed project.
 */

import { execFileSync } from 'node:child_process';
import {
  linkSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import {
  createColorway,
  defaultPalette,
  defaultSeeds,
  isColorwayName,
} from '../src/util/colorway-recipe.js';
import {
  colorwayDirectory,
  readColorwaySources,
} from '../src/tokens/read-colorway-sources.mjs';
import { buildRamp } from '../src/util/color.js';

const root = realpathSync(new URL('../', import.meta.url));
const src = join(root, 'src');
const sourceURL = await colorwayDirectory(new URL('../src/', import.meta.url));
const directory = resolve(fileURLToPath(sourceURL));
const paletteFile = join(directory, 'palette.tokens.json');
const buildScript = join(src, 'tokens/build-tokens.mjs');
const usage =
  'Usage: node scripts/emulsify-colorway.mjs new <name> [--from <colorway> | --seeds <primary,secondary,accent,neutral,support>] [--dry-run]\n' +
  '       node scripts/emulsify-colorway.mjs remove [names…] [--dry-run]';

const ramps = {
  // Achromatic references encode the step lightnesses for the shared starter palette.
  brand: {
    steps: '100 175 200 225 300 400 500 600 700 800 850 875 885 900 950 1000',
    tones: 'f2 e9 e6 e1 ce b8 a4 94 76 58 52 4a 43 3a 2c 1c',
  },
  accent: {
    steps: '100 200 300 400 500 600 700 800 900 1000',
    tones: 'f7 ef e1 d3 c7 bc 97 71 4b 25',
  },
  neutral: {
    steps: '75 100 125 200 300 400 500 550 575 600 700 800 900 1000',
    tones: 'f1 eb e5 d6 ae 85 5d 4e 41 34 2a 20 15 0a',
  },
  support: {
    steps: '100 200 300 400 500 600 700 800 900 1000',
    tones: 'ee dd bd 9e 82 6c 56 40 2a 14',
  },
};

function color(value, description) {
  return { $value: value, $type: 'color', $description: description };
}

function starterPalette() {
  const palette = {};
  for (const [family, { steps, tones }] of Object.entries(ramps)) {
    const seed = defaultSeeds[family === 'brand' ? 'primary' : family];
    const grays = tones.split(' ');
    const reference = Object.fromEntries(
      steps.split(' ').map((step, i) => [step, `#${grays[i].repeat(3)}`]),
    );
    palette[family] = Object.fromEntries(
      Object.entries(buildRamp(seed, reference)).map(([step, value]) => [
        step,
        color(value, `Sets the ${step} step of the ${family} ramp.`),
      ]),
    );
  }
  for (const [name, value] of Object.entries(defaultPalette)) {
    palette[name] = color(value, `Sets the ${name} palette color.`);
  }
  return { palette };
}

function parseSeeds(list) {
  const values = list.split(',');
  const families = Object.keys(defaultSeeds);
  if (
    values.length !== families.length ||
    values.some((value) => !/^#(?:[a-f\d]{3}|[a-f\d]{6})$/iu.test(value.trim()))
  ) {
    throw new Error(
      'Pass five comma-separated hex colors to --seeds: primary, secondary, accent, neutral, support.',
    );
  }
  return Object.fromEntries(families.map((key, i) => [key, values[i].trim()]));
}

function colorwayPath(name) {
  if (!isColorwayName(name)) {
    throw new Error(`Invalid colorway slug: ${JSON.stringify(name)}.`);
  }
  return join(directory, `${name}.tokens.json`);
}

function existingPath(path, type) {
  const stat = lstatSync(path, { throwIfNoEntry: false });
  if (!stat) return undefined;
  if (!stat[type]() || realpathSync(path) !== path) {
    throw new Error(
      `Refusing to change an unexpected path: ${relative(root, path)}.`,
    );
  }
  return stat;
}

function addColorway(name, { from, seeds }, { colorways, defaultColorway }) {
  const path = colorwayPath(name);
  if (existingPath(path, 'isFile')) {
    throw new Error(`Colorway "${name}" already exists.`);
  }
  const sourceName =
    seeds === undefined ? (from ?? defaultColorway) : undefined;
  if (
    (from !== undefined || sourceName) &&
    !Object.hasOwn(colorways, sourceName)
  ) {
    throw new Error(`Unknown colorway: ${sourceName}.`);
  }

  const writes = [];
  if (!existingPath(paletteFile, 'isFile')) {
    writes.push({ path: paletteFile, data: starterPalette() });
  }
  let data;
  if (sourceName) {
    data = structuredClone(colorways[sourceName]);
    const settings = data.$extensions?.['org.emulsify'];
    if (settings?.name === sourceName) settings.name = name;
    for (const variant of ['light', 'dark']) {
      for (const [role, token] of Object.entries(data[variant]))
        token.$description = `Sets the ${role.replaceAll('-', ' ')} role color.`;
    }
  } else {
    const result = createColorway({
      name,
      seeds: seeds === undefined ? defaultSeeds : parseSeeds(seeds),
    });
    data = result.file;
    for (const { variation, role, from, to } of result.adjustments) {
      console.log(
        `Adjusted ${variation} ${role} from ${from} to ${to} for contrast.`,
      );
    }
  }
  writes.push({ path, data });
  return writes;
}

function removeColorways(names, { colorwayNames }) {
  const paths = (names.length ? [...new Set(names)] : colorwayNames).map(
    colorwayPath,
  );
  if (!names.length && existingPath(paletteFile, 'isFile')) {
    paths.push(paletteFile);
  }
  return paths.map((path) => {
    const stat = existingPath(path, 'isFile');
    if (!stat)
      throw new Error(
        `Unknown colorway: ${relative(directory, path).replace(/\.tokens\.json$/u, '')}.`,
      );
    return { path, original: readFileSync(path), mode: stat.mode };
  });
}

function rebuild() {
  execFileSync(process.execPath, [buildScript], {
    cwd: root,
    stdio: 'inherit',
  });
}

function writeColorway(path, data) {
  const scratch = mkdtempSync(join(directory, '.emulsify-colorway-'));
  const staged = join(scratch, 'colorway.json');
  try {
    writeFileSync(staged, `${JSON.stringify(data, null, 2)}\n`);
    // Publish the complete file atomically and refuse to replace an existing file.
    linkSync(staged, path);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

function apply(changes) {
  mkdirSync(directory, { recursive: true });
  const completed = [];
  try {
    for (const change of changes) {
      const { path, data } = change;
      if (data) writeColorway(path, data);
      else unlinkSync(path);
      completed.push(change);
    }
    rebuild();
  } catch (error) {
    for (const { path, original, mode } of completed.reverse()) {
      if (original) writeFileSync(path, original, { flag: 'wx', mode });
      else unlinkSync(path);
    }
    // A failed rebuild can have updated some generated files already.
    if (completed.length) rebuild();
    throw error;
  }
}

async function run() {
  const {
    values: { 'dry-run': dryRun, from, seeds, help },
    positionals: [command, ...names],
  } = parseArgs({
    allowPositionals: true,
    options: {
      'dry-run': { type: 'boolean' },
      from: { type: 'string' },
      seeds: { type: 'string' },
      help: { type: 'boolean' },
    },
  });
  if (help) {
    console.log(usage);
    return;
  }
  if (
    (command === 'new' && names.length !== 1) ||
    (from !== undefined && seeds !== undefined) ||
    (command === 'remove' && (from !== undefined || seeds !== undefined)) ||
    !['new', 'remove'].includes(command)
  )
    throw new Error(usage);

  existingPath(src, 'isDirectory');
  existingPath(directory, 'isDirectory');
  const sources = await readColorwaySources(sourceURL);
  const changes =
    command === 'new'
      ? addColorway(names[0], { from, seeds }, sources)
      : removeColorways(names, sources);
  if (!changes.length) {
    console.log('No colorways or palette to remove.');
    return;
  }
  if (!dryRun) apply(changes);
  for (const { path, data } of changes) {
    const action = data ? 'create' : 'remove';
    console.log(
      `${dryRun ? `Would ${action}` : data ? 'Created' : 'Removed'} ${relative(root, path)}.`,
    );
  }
  if (dryRun) console.log('Would rebuild the tokens and colorway metadata.');
}

try {
  await run();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
