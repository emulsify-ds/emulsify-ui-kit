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
import { parseThemeFile, resolveThemeFile } from '../src/util/theme-file.js';

const root = resolve(import.meta.dirname, '..');
const read = (path) => readFileSync(path, 'utf8');
const readJson = (path) => JSON.parse(read(path));
const baseCss = read(join(root, 'src/base/tokens/_custom-properties.scss'));
const baseTokens = readJson(join(root, 'src/base/tokens/tokens.json'));
const tokenSource = join(root, 'src/tokens');
const cli = join(tokenSource, 'check-tokens.mjs');
const build = join(tokenSource, 'build-tokens.mjs');
const baseRampNames = baseTokens.reference
  .map(({ name }) => name)
  .filter((name) => /^--pal-(brand|accent|neutral)-\d+$/u.test(name));

for (const name of ['basil', 'plum']) {
  test(`${name} CSS and DTCG overlays match and pass token contrast`, async (t) => {
    const css = join(root, 'src/storybook/brands', `${name}.css`);
    const dtcg = join(
      import.meta.dirname,
      'fixtures/brands',
      `${name}.tokens.json`,
    );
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
    for (const token of baseRampNames)
      assert.ok(Object.hasOwn(theme.root, token));

    const output = await mkdtemp(join(tmpdir(), 'emulsify-sample-brand-'));
    t.after(() => rm(output, { recursive: true, force: true }));
    execFileSync(
      process.execPath,
      [build, '--overlay', dtcg, '--out', output],
      { cwd: root, encoding: 'utf8' },
    );

    const builtDtcg = resolveThemeFile(
      read(join(output, '_custom-properties.scss')),
      readJson(join(output, 'tokens.json')),
    );
    assert.deepEqual(resolveThemeFile(baseCss, baseTokens, theme), builtDtcg);
  });
}
