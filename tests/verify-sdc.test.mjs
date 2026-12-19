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
  const write = (file, contents = 'fixture') => {
    mkdirSync(dirname(join(cwd, file)), { recursive: true });
    writeFileSync(join(cwd, file), contents);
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
  write(
    'project.emulsify.json',
    JSON.stringify({
      variant: {
        structureImplementations: [
          {
            name: 'components',
            storybook: ['components.json', 'components.summary.json'],
          },
          {
            name: 'base',
            storybook: [
              'guide/**',
              '_editor-controls.twig',
              'tokens/tokens.json',
              'demo.scss',
            ],
          },
          { name: 'layout' },
          { name: 'examples', storybook: true },
        ],
      },
    }),
  );
  for (const path of [
    'assets/icons.svg',
    'base/base.css',
    'base/normalize.LICENSE.md',
    'base/_url.twig',
    'base/_status.twig',
    'base/_colorways.twig',
    'layout/layout.css',
    'layout/container/container.js',
    'layout/container/container.twig',
    'layout/grid/grid.twig',
    'layout/placeholder/placeholder.twig',
    'storybook/base/demo.css',
    'storybook/examples/welcome/cover.js',
  ])
    write(`dist/${path}`);
  write('src/components/components.json');
  write('src/components/navigation/menu/notes.mdx');
  verify();

  for (const file of [...files, `${entry}.css`]) {
    rmSync(join(cwd, 'components', file));
    verify(file.endsWith('.component.yml') ? 'Built schemas' : file);
    write(`components/${file}`);
  }
  write(`dist/css/${entry}.css`);
  verify('Unexpected split');
  rmSync(join(cwd, 'dist/css'), { recursive: true });
  for (const root of ['components', 'examples', 'css', 'js']) {
    mkdirSync(join(cwd, 'dist', root));
    verify(`Unexpected dist/${root}`);
    rmSync(join(cwd, 'dist', root), { recursive: true });
  }
  for (const path of [
    'dist/base/guide/page.twig',
    'dist/base/_editor-controls.twig',
    'dist/base/tokens/tokens.json',
    'dist/base/demo.css',
    'dist/layout/sb-grid.css',
    'dist/storybook/examples/welcome/page.twig',
    'dist/storybook/base/notes.mdx',
    'dist/layout/src',
    'components/components.summary.json',
    'components/navigation/menu/sb-menu.css',
    'components/navigation/menu/notes.mdx',
    'components/src',
  ]) {
    write(path.endsWith('/src') ? `${path}/file.css` : path);
    verify(path);
    rmSync(join(cwd, path), { recursive: true });
  }
  verify();
});
