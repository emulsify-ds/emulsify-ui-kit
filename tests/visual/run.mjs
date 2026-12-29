/** @file Compare two Storybooks in one Chromium. Only the detached base is cached. */
import { execFileSync, spawn } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from '@playwright/test';
import metadata from '@playwright/test/package.json' with { type: 'json' };
import {
  startPaletteServer,
  storybookGlobals,
} from '../../scripts/storybook-globals.mjs';
import { select, hash } from './cases.mjs';
import { gallery } from './gallery.mjs';

const { values } = parseArgs({
  options: {
    gallery: { type: 'boolean' },
    merge: { type: 'boolean' },
    key: { type: 'boolean' },
    shard: { type: 'string' },
    grep: { type: 'string' },
    base: { type: 'string', default: 'origin/release-2.x' },
  },
});
const read = (file) => JSON.parse(readFileSync(file));
const command = (cmd, args, cwd) =>
  execFileSync(cmd, args, { cwd, stdio: 'inherit' });
const build = (cwd) => command('npm', ['run', 'storybook-build'], cwd);
const cli = resolve('node_modules/@playwright/test/cli.js');

function url(server, shot) {
  const { id, args, viewMode = 'story' } = shot;
  const query = new URLSearchParams({
    id,
    viewMode,
    globals: storybookGlobals(shot),
  });
  if (args) query.set('args', args);
  return server.urlFor(shot.palette) + '/iframe.html?' + query;
}

async function run(shots, base, source) {
  const servers = [];
  const serve = async (root) => {
    const server = await startPaletteServer(
      root,
      shots.map((s) => s.palette),
    );
    servers.push(server);
    return server;
  };
  try {
    const before = source && (await serve(source));
    const after = !values.gallery && (await serve('.out'));
    for (const shot of shots) {
      if (before && shot.status !== 'new') shot.base = url(before, shot);
      if (after && shot.status !== 'removed') shot.head = url(after, shot);
    }
    writeFileSync('.visual/plan.json', JSON.stringify(shots));
    rmSync('.visual/results.json', { force: true });
    const blob = Boolean(values.shard && !values.gallery);
    const exit = await new Promise((done, reject) => {
      spawn(
        process.execPath,
        [cli, 'test', '--config', 'tests/visual/playwright.config.mjs'],
        {
          stdio: 'inherit',
          env: {
            ...process.env,
            VISUAL_BASE: resolve(base),
            VISUAL_BLOB: blob ? '1' : '',
          },
        },
      )
        .on('error', reject)
        .on('close', done);
    });
    if (!existsSync('.visual/results.json'))
      throw new Error('Incomplete picture run. See Playwright failures above.');
    const { total, changes } = read('.visual/results.json');
    console.log(total + ' pictures, ' + changes.length + ' differences.');
    if (exit !== 0 && !(blob && exit === 1 && changes.length))
      process.exitCode = 1;
  } finally {
    await Promise.all(servers.map((server) => server.close()));
  }
}

async function main() {
  if (values.merge && values.gallery) return gallery('.visual/base');
  if (!values.shard && !values.key) build('.');
  const head = read('.out/index.json');
  const key = hash(
    JSON.stringify([
      metadata.version,
      process.platform,
      process.arch,
      values.shard,
      select(head),
      ...[
        'pictures.spec.mjs',
        'cases.mjs',
        '../../scripts/storybook-globals.mjs',
        'states.mjs',
        'playwright.config.mjs',
        '../fixtures/palettes/custom.css',
      ].map((file) => hash(readFileSync(new URL(file, import.meta.url)))),
    ]),
  );
  if (values.key) return console.log(key);
  if (!existsSync(chromium.executablePath()))
    command(process.execPath, [cli, 'install', 'chromium']);
  const sha =
    !values.gallery &&
    execFileSync(
      'git',
      ['rev-parse', '--verify', '--end-of-options', values.base + '^{commit}'],
      { encoding: 'utf8' },
    ).trim();
  const base =
    values.shard && process.env.CI
      ? '.visual/base'
      : values.gallery
        ? '.visual/current'
        : '.visual/bases/' + sha + '-' + key;
  if (values.gallery) rmSync(base, { recursive: true, force: true });
  mkdirSync(join(base, 'pictures'), { recursive: true });
  const index = join(base, 'index.json');
  const cached = existsSync(index) && read(index);
  let worktree;
  try {
    let shots = select(head, cached, values.grep, values.shard);
    let source;
    if (values.gallery) {
      source = '.out';
      writeFileSync(index, JSON.stringify(head));
    } else if (
      !cached ||
      shots.some(
        (s) =>
          s.status !== 'new' && !existsSync(join(base, 'pictures', s.file)),
      )
    ) {
      const dir = mkdtempSync(join(tmpdir(), 'kit-visual-'));
      command('git', ['worktree', 'add', '--detach', dir, sha]);
      worktree = dir;
      command('npm', ['ci'], dir);
      build(dir);
      source = join(dir, '.out');
      const before = read(join(source, 'index.json'));
      writeFileSync(index, JSON.stringify(before));
      shots = select(head, before, values.grep, values.shard);
    } else console.log('Using cached base pictures for ' + sha);
    if (!shots.length) throw new Error('No matching pictures.');
    await run(shots, base, source);
    if (values.gallery && !values.shard && !process.exitCode) gallery(base);
  } finally {
    if (worktree) command('git', ['worktree', 'remove', worktree]);
  }
}

await main();
