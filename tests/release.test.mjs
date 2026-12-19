/**
 * @file Verifies the release workflows and versioning rules.
 */

import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { analyzeCommits } from '@semantic-release/commit-analyzer';
import { generateNotes } from '@semantic-release/release-notes-generator';
import resolveConfig from 'semantic-release/lib/get-config.js';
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
  const { options, plugins } = await resolveConfig(context, { dryRun: true });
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

const releaseNotes = (...messages) =>
  generateNotes(pluginOptions('@semantic-release/release-notes-generator'), {
    cwd: process.cwd(),
    env: {},
    logger,
    options: { repositoryUrl: config.repositoryUrl },
    lastRelease: { version: '1.11.0', gitTag: '1.11.0' },
    nextRelease: { version: '2.0.0', gitTag: '2.0.0', type: 'major' },
    commits: messages.map((message, index) => commit(message, index + 1)),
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

test('the notes template matches the generator preset after removing highlights', async () => {
  const generatorRequire = createRequire(
    require.resolve('@semantic-release/release-notes-generator'),
  );
  const { default: loadAngular } = await import(
    pathToFileURL(generatorRequire.resolve('conventional-changelog-angular'))
      .href
  );
  const { writer } = await loadAngular();
  const { writerOpts } = pluginOptions(
    '@semantic-release/release-notes-generator',
  );

  assert.equal(
    writerOpts.mainTemplate.replace(
      '{{#if highlights}}{{highlights}}\n\n{{/if}}',
      '',
    ),
    writer.mainTemplate,
  );
});
