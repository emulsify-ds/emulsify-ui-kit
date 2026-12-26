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
import { isColorwayName } from '../src/tokens/brand-overlay.mjs';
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
  'Usage: node scripts/emulsify-colorway.mjs new <name> [--from <colorway>] [--dry-run]\n' +
  '       node scripts/emulsify-colorway.mjs remove [names…] [--dry-run]';

const ramps = {
  // Achromatic references encode the step lightnesses for the builder ramp.
  brand: {
    seed: '#007fb6',
    steps: '100 175 200 225 300 400 500 600 700 800 850 875 885 900 950 1000',
    tones: 'f2 e9 e6 e1 ce b8 a4 94 76 58 52 4a 43 3a 2c 1c',
  },
  accent: {
    seed: '#ffa705',
    steps: '100 200 300 400 500 600 700 800 900 1000',
    tones: 'f7 ef e1 d3 c7 bc 97 71 4b 25',
  },
  neutral: {
    seed: '#3e525b',
    steps: '75 100 125 200 300 400 500 550 575 600 700 800 900 1000',
    tones: 'f1 eb e5 d6 ae 85 5d 4e 41 34 2a 20 15 0a',
  },
  support: {
    seed: '#ae259e',
    steps: '100 200 300 400 500 600 700 800 900 1000',
    tones: 'ee dd bd 9e 82 6c 56 40 2a 14',
  },
};

function color(value, description) {
  return { $value: value, $type: 'color', $description: description };
}

function starterPalette() {
  const palette = {};
  for (const [family, { steps, tones, seed }] of Object.entries(ramps)) {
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
  for (const [name, value] of Object.entries({
    white: '#ffffff',
    black: '#000000',
    success: '#337b32',
    info: '#16bdde',
    warning: '#f6c40f',
    error: '#bd1919',
    'error-dark': '#d80f0f',
  })) {
    palette[name] = color(value, `Sets the ${name} palette color.`);
  }
  return { palette };
}

// Palette paths for the light and dark variations of the first colorway.
const starterRoles = {
  body: ['neutral.900', 'white'],
  heading: ['neutral.700', 'neutral.100'],
  background: ['white', 'neutral.700'],
  'layer-1': ['neutral.75', 'neutral.600'],
  'layer-2': ['neutral.125', 'neutral.575'],
  'field-1': ['neutral.100', 'neutral.600'],
  'field-2': ['white', 'neutral.550'],
  border: ['neutral.500', 'neutral.300'],
  primary: ['brand.600', 'brand.400'],
  secondary: ['neutral.600', 'neutral.200'],
  link: ['brand.800', 'brand.300'],
  'link-hover': ['brand.1000', 'brand.100'],
  focus: ['brand.900', 'brand.400'],
  success: ['success', 'success'],
  info: ['info', 'info'],
  warning: ['warning', 'warning'],
  error: ['error', 'error-dark'],
  'on-error': ['white', 'white'],
};

function roleDescription(role) {
  return `Sets the ${role.replaceAll('-', ' ')} role color.`;
}

function starterColorway() {
  const colorway = {};
  for (const [index, variation] of ['light', 'dark'].entries()) {
    colorway[variation] = Object.fromEntries(
      Object.entries(starterRoles).map(([role, paths]) => [
        role,
        color(`{palette.${paths[index]}}`, roleDescription(role)),
      ]),
    );
    colorway[variation].texture = color(
      'transparent',
      roleDescription('texture'),
    );
  }
  return colorway;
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

function addColorway(name, from, { colorways, defaultColorway }) {
  const path = colorwayPath(name);
  if (existingPath(path, 'isFile')) {
    throw new Error(`Colorway "${name}" already exists.`);
  }
  const sourceName = from ?? defaultColorway;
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
  const source = sourceName ? colorways[sourceName] : starterColorway();
  const data = structuredClone(source);
  for (const variant of ['light', 'dark']) {
    for (const [role, token] of Object.entries(data[variant]))
      token.$description = roleDescription(role);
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
    values: { 'dry-run': dryRun, from, help },
    positionals: [command, ...names],
  } = parseArgs({
    allowPositionals: true,
    options: {
      'dry-run': { type: 'boolean' },
      from: { type: 'string' },
      help: { type: 'boolean' },
    },
  });
  if (help) {
    console.log(usage);
    return;
  }
  if (
    (command === 'new' && names.length !== 1) ||
    (command === 'remove' && from !== undefined) ||
    !['new', 'remove'].includes(command)
  )
    throw new Error(usage);

  existingPath(src, 'isDirectory');
  existingPath(directory, 'isDirectory');
  const sources = await readColorwaySources(sourceURL);
  const changes =
    command === 'new'
      ? addColorway(names[0], from, sources)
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
