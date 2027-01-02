/**
 * @file Verifies the release workflows and versioning rules.
 */

import assert from 'node:assert/strict';
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import test from 'node:test';
import { analyzeCommits } from '@semantic-release/commit-analyzer';
import { generateNotes } from '@semantic-release/release-notes-generator';
import { resolveConfig } from '@semantic-release/core';
import { prepare } from '@semantic-release/exec';
import * as rollout from '../config/semantic-release-v2.js';

const require = createRequire(import.meta.url);
const config = require('../release.config.cjs');
const pluginOptions = (name) =>
  config.plugins.find(
    (plugin) => Array.isArray(plugin) && plugin[0] === name,
  )[1];
const logger = {
  log() {},
  warn() {},
  error() {},
  success() {},
  scope() {
    return this;
  },
};
const commit = (message, index = 1) => ({
  message,
  hash: index.toString(16).padStart(40, '0'),
  committerDate: '2026-11-20T12:00:00Z',
});

for (const [message, expected] of [
  ['fix: repair a component', 'patch'],
  ['feat: add a component', 'minor'],
  ['feat!: replace the public API', 'major'],
  ['fix(component)!: remove an old option', 'major'],
  [
    'refactor: replace an API\n\nBREAKING CHANGE: the old API was removed',
    'major',
  ],
  ['chore: update dependencies', null],
]) {
  test(`conventional release type: ${message.split('\n')[0]}`, async () => {
    assert.equal(
      await analyzeCommits(pluginOptions('@semantic-release/commit-analyzer'), {
        cwd: process.cwd(),
        commits: [commit(message)],
        logger,
      }),
      expected,
    );
  });
}

test('the 2.0.0 rollout happens once and survives a non-conventional merge title', () => {
  const context = {
    lastRelease: { version: '1.12.0' },
    commits: [commit('Merge release-2.x')],
  };
  assert.equal(rollout.analyzeCommits({}, context), 'major');
  assert.doesNotThrow(() =>
    rollout.verifyRelease(
      {},
      { ...context, nextRelease: { version: '2.0.0' } },
    ),
  );
  assert.throws(() =>
    rollout.verifyRelease(
      {},
      { ...context, nextRelease: { version: '1.13.0' } },
    ),
  );
  assert.throws(() =>
    rollout.verifyRelease(
      {},
      { lastRelease: {}, nextRelease: { version: '1.0.0' } },
    ),
  );
  for (const version of ['2.0.0', '2.0.1', '3.0.0']) {
    assert.equal(
      rollout.analyzeCommits({}, { lastRelease: { version } }),
      undefined,
    );
    assert.doesNotThrow(() =>
      rollout.verifyRelease(
        {},
        { lastRelease: { version }, nextRelease: { version: '3.0.1' } },
      ),
    );
  }
});

test('the configured plugin pipeline forces the rollout once and then follows conventional commits', async () => {
  const context = {
    cwd: process.cwd(),
    env: {},
    logger,
    stdout: process.stdout,
    stderr: process.stderr,
  };
  const { options, plugins } = await resolveConfig(
    context,
    { dryRun: true },
    { buildPlugins: true },
  );
  for (const [version, message, expected] of [
    ['1.11.0', 'Merge release-2.x', 'major'],
    ['1.12.0', 'fix: update dependencies', 'major'],
    ['2.0.0', 'fix: repair a component', 'patch'],
    ['2.0.0', 'feat: add a component', 'minor'],
    ['2.0.0', 'feat!: change the public API', 'major'],
    ['2.0.0', 'chore: update dependencies', undefined],
  ]) {
    assert.equal(
      await plugins.analyzeCommits({
        ...context,
        options,
        lastRelease: { version },
        commits: [commit(message)],
      }),
      expected,
      `${version} + ${message}`,
    );
  }
});

test('prepare updates both package versions and runs the index lifecycle even on a retry', async (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'kit-prepare-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const file of ['package.json', 'package-lock.json', 'src']) {
    cpSync(file, join(cwd, file), { recursive: true });
  }
  symlinkSync(resolve('scripts'), join(cwd, 'scripts'), 'junction');
  const assets = [
    'package.json',
    'package-lock.json',
    'src/components/components.json',
    'src/components/components.summary.json',
  ];
  assert.deepEqual(pluginOptions('@semantic-release/git').assets, assets);
  const plugins = config.plugins.map((plugin) =>
    Array.isArray(plugin) ? plugin[0] : plugin,
  );
  assert.ok(!plugins.includes('@semantic-release/npm'));
  assert.ok(
    plugins.indexOf('@semantic-release/exec') <
      plugins.indexOf('@semantic-release/git'),
  );
  const version = '2.1.0';
  for (const index of assets.slice(2)) {
    // A retry must repair stale indexes even if the version already matches.
    writeFileSync(join(cwd, index), '{}');
    await prepare(pluginOptions('@semantic-release/exec'), {
      cwd,
      env: process.env,
      logger,
      stdout: process.stdout,
      stderr: process.stderr,
      nextRelease: { version },
    });
    for (const file of assets) {
      const data = JSON.parse(readFileSync(join(cwd, file), 'utf8'));
      assert.equal(data.version, version, file);
      if (file === 'package-lock.json')
        assert.equal(data.packages[''].version, version);
      if (file.startsWith('src/')) assert.ok(data.components.length);
    }
  }
});

const notesOptions = pluginOptions('@semantic-release/release-notes-generator');
const renderNotes = (options, messages) =>
  generateNotes(options, {
    cwd: process.cwd(),
    env: {},
    logger,
    options: { repositoryUrl: config.repositoryUrl },
    lastRelease: { version: '1.11.0', gitTag: '1.11.0' },
    nextRelease: { version: '2.0.0', gitTag: '2.0.0', type: 'major' },
    commits: messages.map((message, index) => commit(message, index + 1)),
  });

const releaseNotes = (...messages) => renderNotes(notesOptions, messages);

const readDoc = (path) =>
  readFileSync(new URL(`../docs/${path}.md`, import.meta.url), 'utf8')
    .replaceAll('\r\n', '\n')
    .trim();
const prose = (text) => text.replace(/\s+/g, ' ').trim();
const description = readDoc('2.0/release-pr');
const squash = readDoc('2.0/release-merge-message');
const { engines } = require('../package.json');
const { components, layouts } = require('../src/components/components.json');

// The migration guide identifies additions since 1.x. The index owns their status.
const additions = readDoc('migration-2.0')
  .split('### New components\n')
  .at(1)
  .split('\n#')[0];
const titles = Array.from(
  additions.matchAll(/^- \*\*([^*]+)\*\*/gm),
  (m) => m[1],
);

for (const [name, text] of [
  ['description', description],
  ['squash message', squash],
]) {
  test(`release ${name} requires the package Node floor`, () => {
    const floors = [
      ...prose(text).matchAll(
        /\bNode(?:\.js)?\s+(?:>=\s*)?(\d+\.\d+\.\d+)\b/gi,
      ),
    ];
    assert.deepEqual(
      floors.map(([, version]) => `>=${version}`),
      [engines.node],
    );
  });

  test(`release ${name} omits retired components and flags`, () => {
    assert.doesNotMatch(
      prose(text),
      /\bsummary[-_ ]?box\b|\blisting\b|--themes\b/i,
    );
  });

  test(`release ${name} agrees with the component index`, () => {
    const record = prose(text);
    const counts = record.match(
      /(\d+) components \((\d+) stable, (\d+) experimental\) and (\d+) layouts/,
    );
    assert.ok(counts, 'Include component, status and layout counts');
    assert.deepEqual(counts.slice(1).map(Number), [
      components.length,
      components.filter((entry) => entry.status === 'stable').length,
      components.filter((entry) => entry.status === 'experimental').length,
      layouts.length,
    ]);

    const named = [];
    for (const [, status, list] of record.matchAll(
      /New (stable|experimental) components include ([^.]+)\./g,
    )) {
      for (const title of list.split(/, | and /)) {
        const component = components.find((entry) => entry.title === title);
        assert.ok(component, `Unknown component: ${title}`);
        assert.equal(component.status, status, title);
        named.push(title);
      }
    }
    assert.ok(titles.length, 'Expected new components in the migration guide');
    assert.deepEqual(named.sort(), [...titles].sort());
    if (name === 'description') {
      assert.ok(record.includes(`there are ${titles.length} additions.`));
      const [, names] = record.match(/layouts — ([^.]+)\./) ?? [];
      assert.deepEqual(
        names?.split(/, | and /).sort(),
        layouts.map(({ title }) => title).sort(),
      );
    }
  });
}

test('the release squash retains its highlights and every individual footer', async () => {
  const [subject, highlights, ...footers] = squash.split('\n\n');
  assert.match(subject, /^feat!: .+$/);
  assert.ok(
    highlights && footers.length,
    'Include highlights and breaking changes',
  );
  assert.equal(
    footers.length,
    squash.match(/^BREAKING CHANGE: /gm)?.length,
    'Separate the highlights and each footer with one blank line',
  );
  const changes = footers.map((footer) => {
    assert.match(footer, /^BREAKING CHANGE: \S/);
    return prose(footer.slice('BREAKING CHANGE: '.length));
  });
  const notes = await releaseNotes(squash);
  const [contents, breaking] = notes.split('\n### BREAKING CHANGES\n');
  const [intro] = contents.split('\n### Features\n');
  assert.equal(prose(intro.split('\n').slice(1).join('\n')), prose(highlights));
  assert.ok(breaking, 'Release notes dropped the breaking changes');
  const bullets = breaking.trim().split(/^\* /m).slice(1).map(prose);
  assert.deepEqual(bullets.sort(), changes.sort());
});

test('release notes include features, fixes, and breaking changes', async () => {
  const notes = await releaseNotes(
    'feat: add the new component',
    'fix: repair the old component',
    'feat!: replace the old API\n\nBREAKING CHANGE: consumers must use the new API',
    'chore!: require Node 24',
  );
  for (const text of [
    '2.0.0',
    'add the new component',
    'repair the old component',
    'consumers must use the new API',
    'require Node 24',
  ]) {
    assert.ok(notes.includes(text), `Release notes omit ${text}`);
  }
});

test('a breaking squash keeps its highlights and all breaking changes', async () => {
  const highlights = [
    'This release wraps up the migration work (#190).',
    'Use the release notes to plan your update.',
    '',
    '- Add two new components.',
    '- Update the theme starter.',
  ].join('\n');
  const changes = Array.from(
    { length: 21 },
    (_, index) => `Use the replacement API for option ${index + 1}.`,
  );
  const notes = await releaseNotes(
    [
      'feat!: release the updated kit',
      highlights,
      ...changes.map((change) => `BREAKING CHANGE: ${change}`),
    ].join('\n\n'),
  );
  const [contents, breakingChanges] = notes.split('\n### BREAKING CHANGES\n');
  const [header, ...body] = contents.split('\n');

  assert.match(header, /^# \[2\.0\.0\]\(/);
  assert.ok(body.join('\n').trimStart().startsWith(`${highlights}\n\n`));
  assert.match(contents, /^### Features\n/m);
  assert.match(contents, /^\* release the updated kit /m);
  assert.deepEqual(
    breakingChanges.trim().split('\n').sort(),
    changes.map((change) => `* ${change}`).sort(),
  );
});

test('a footer-only breaking commit and a regular feature leave highlights empty', async () => {
  const notes = await releaseNotes(
    'feat!: replace the navigation API\n\nBREAKING-CHANGE: pass an item list',
    'feat: add a template\n\nThis detail belongs in the commit body.',
  );
  const [intro] = notes.split('\n### Features\n');

  assert.match(intro.trim(), /^# \[2\.0\.0\]\([^\n]+\) \([0-9-]+\)$/);
  assert.doesNotMatch(notes, /This detail belongs in the commit body\./);
  assert.match(notes, /^\* pass an item list$/m);
});

test('the preset renders the same notes apart from the squash highlights', async () => {
  const highlights = 'This breaking release changes the card API.';
  const messages = [
    'feat!: change the card\n\n' +
      highlights +
      '\n\nBREAKING CHANGE: Use the new prop.',
    'fix: repair the heading',
  ];
  const { preset, parserOpts, writerOpts } = notesOptions;
  const standard = await renderNotes(
    {
      preset,
      parserOpts,
      writerOpts: { commitsSort: writerOpts.commitsSort },
    },
    messages,
  );
  const notes = await releaseNotes(...messages);
  assert.ok(notes.includes(highlights));
  assert.equal(notes.replace(highlights + '\n\n', ''), standard);
});
