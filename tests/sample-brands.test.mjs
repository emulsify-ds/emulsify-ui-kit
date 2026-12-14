/**
 * @file Verifies the sample brand themes and their project overlay twins.
 */

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import {
  exportBuilderCss,
  exportBuilderOverlay,
} from '../src/util/storybook-theme-file.js';
import { themeBuilderPresets } from '../src/util/storybook-theme-presets.js';
import { parseThemeFile, resolveThemeFile } from '../src/util/theme-file.js';

const root = resolve(import.meta.dirname, '..');
const read = (path) => readFileSync(path, 'utf8');
const readJson = (path) => JSON.parse(read(path));
const builtCss = (directory) =>
  ['_custom-properties.scss', '_colorway-properties.scss']
    .map((file) => read(join(directory, file)))
    .join('');
const baseCss = builtCss(join(root, 'src/base/tokens'));
const baseTokens = readJson(join(root, 'src/base/tokens/tokens.json'));
const summary = readJson(join(root, 'src/components/components.summary.json'));
const tokenSource = join(root, 'src/tokens');
const cli = join(tokenSource, 'check-tokens.mjs');
const build = join(tokenSource, 'build-tokens.mjs');
const baseRampNames = baseTokens.reference
  .map(({ name }) => name)
  .filter((name) => /^--pal-(brand|accent|neutral|support)-\d+$/u.test(name));

for (const title of ['Basil', 'Plum']) {
  const name = title.toLowerCase();
  test(`${title} export matches its CSS and DTCG files and passes token contrast`, async (t) => {
    const css = join(root, 'src/storybook/brands', `${name}.css`);
    const dtcg = join(
      import.meta.dirname,
      'fixtures/brands',
      `${name}.tokens.json`,
    );
    const settings = themeBuilderPresets[title];
    assert.equal(
      exportBuilderCss(settings, baseTokens, summary.version),
      read(css),
    );
    assert.equal(exportBuilderOverlay(settings, baseTokens), read(dtcg));
    for (const [option, file] of [
      ['--theme', css],
      ['--overlay', dtcg],
    ]) {
      const result = execFileSync(process.execPath, [cli, option, file], {
        cwd: root,
        encoding: 'utf8',
      });
      assert.match(result, /token contrast checks passed/u);
    }

    const theme = parseThemeFile(read(css), baseTokens);
    assert.deepEqual(
      theme.themes,
      {},
      'Samples should only override root tokens',
    );
    assert.equal(
      baseRampNames.filter((token) => token.startsWith('--pal-support-'))
        .length,
      10,
    );
    for (const token of baseRampNames)
      assert.ok(Object.hasOwn(theme.root, token));
    assert.deepEqual(Object.keys(theme.root).sort(), [...baseRampNames].sort());
    assert.deepEqual(Object.keys(readJson(dtcg)), ['palette', '$extensions']);

    const output = await mkdtemp(join(tmpdir(), 'emulsify-sample-brand-'));
    t.after(() => rm(output, { recursive: true, force: true }));
    execFileSync(
      process.execPath,
      [build, '--overlay', dtcg, '--out', output],
      { cwd: root, encoding: 'utf8' },
    );

    const builtDtcg = resolveThemeFile(
      builtCss(output),
      readJson(join(output, 'tokens.json')),
    );
    assert.deepEqual(resolveThemeFile(baseCss, baseTokens, theme), builtDtcg);
  });
}
