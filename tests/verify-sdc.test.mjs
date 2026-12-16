/**
 * @file Exercise the Drupal output check against a small installed project.
 */

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';

test('checks nested components against source, including partials and assets', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'verify-sdc-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const write = (file) => {
    mkdirSync(dirname(join(cwd, file)), { recursive: true });
    writeFileSync(join(cwd, file), 'fixture');
  };
  const verify = (failure) => {
    const { status, stderr } = spawnSync(
      process.execPath,
      [resolve('scripts/verify-sdc.mjs')],
      { cwd, encoding: 'utf8' },
    );
    if (failure) {
      assert.notEqual(status, 0);
      assert.ok(stderr.includes(failure), stderr);
    } else {
      assert.equal(status, 0, stderr);
    }
  };

  const entry = 'navigation/menu/menu';
  const files = [
    'box/box.component.yml',
    'box/box.twig',
    `${entry}.component.yml`,
    `${entry}.twig`,
    `${entry}.js`,
    'navigation/menu/_item.twig',
    'navigation/menu/icon.svg',
  ];
  for (const file of files) {
    write(`src/components/${file}`);
    write(`components/${file}`);
  }
  write(`src/components/${entry}.scss`);
  write(`components/${entry}.css`);
  write('dist/components/components.json');
  verify();

  for (const file of [...files, `${entry}.css`]) {
    rmSync(join(cwd, 'components', file));
    verify(file.endsWith('.component.yml') ? 'Built schemas' : file);
    write(`components/${file}`);
  }
  write(`dist/css/${entry}.css`);
  verify('Unexpected split');
  rmSync(join(cwd, 'dist/css', `${entry}.css`));
  write(`dist/components/${entry}.twig`);
  verify('Unexpected component copy');
});
