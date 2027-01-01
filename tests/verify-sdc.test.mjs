/**
 * @file Exercise the Drupal output check against a small installed project.
 */

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { load as parseYaml } from 'js-yaml';
import { extendConfig } from '../config/emulsify-core/vite/plugins.js';
import manifest from '../system.emulsify.json' with { type: 'json' };

function fixture(t) {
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
    'box/data.json',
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
          manifest.variants[0].structureImplementations.find(
            ({ name }) => name === 'components',
          ),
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
  write('src/components/canvas/sdc-discovery.json');
  write('src/components/navigation/menu/notes.mdx');
  return { cwd, write, verify, entry, files };
}

test('only the Canvas extra hides incompatible SDCs before Drupal mirrors them', (t) => {
  const { cwd, write } = fixture(t);
  symlinkSync(resolve('node_modules'), join(cwd, 'node_modules'), 'dir');
  symlinkSync(resolve('src/skins'), join(cwd, 'src/skins'), 'dir');
  const incompatible = ['banner', 'hero', 'list', 'video'];
  const components = [...incompatible, 'callout'];
  const path = (id) => `components/${id}/${id}.component.yml`;
  const source = (id) => readFileSync(join(cwd, 'src', path(id)), 'utf8');
  for (const id of components) {
    write('src/' + path(id), readFileSync('src/' + path(id), 'utf8'));
  }
  const canvas = 'src/components/canvas/sdc-discovery.json';
  const policy = readFileSync(
    'src/integrations/drupal-canvas/sdc-discovery.json',
    'utf8',
  );
  for (const installed of [false, true, false]) {
    if (installed) write(canvas, policy);
    else rmSync(join(cwd, canvas), { force: true });
    const mirror = { name: 'emulsify-mirror-components-to-root' };
    const plugins = [mirror];
    extendConfig(
      { plugins, build: { rollupOptions: { output: {} } } },
      { env: { projectDir: cwd, platform: 'drupal', SDC: true } },
    );
    for (const id of components) write(path(id), source(id));
    for (const plugin of plugins.slice(0, plugins.indexOf(mirror))) {
      plugin.writeBundle.handler({ dir: cwd });
    }
    for (const id of components) {
      assert.equal(source(id), readFileSync('src/' + path(id), 'utf8'));
      const expected = parseYaml(source(id));
      if (installed && incompatible.includes(id)) expected.noUi = true;
      assert.deepEqual(
        parseYaml(readFileSync(join(cwd, path(id)), 'utf8')),
        expected,
        id,
      );
    }
  }
});

test('checks Lightning CSS variables within each built stylesheet', (t) => {
  const { write, verify, entry } = fixture(t);
  const references =
    '.field{color:var(--lightningcss-light,red)var(--lightningcss-dark,blue)}';
  write(
    'dist/base/base.css',
    references + ':root{--lightningcss-light:initial;--lightningcss-dark: }',
  );
  write('dist/layout/layout.css', '.grid{content:"var(--lightningcss-text)"}');
  verify();

  const partial =
    '.field{--lightningcss-light:initial;/* --lightningcss-dark: */}';
  for (const file of [
    `components/${entry}.css`,
    'dist/storybook/base/demo.css',
    '.out/assets/preview.css',
  ]) {
    write(file, references + partial);
    verify(`${file}: undefined --lightningcss-dark`);
    write(file, '.field{color:var(--clr-body)}');
  }
  verify();
});

test('checks nested components against source, including partials and assets', (t) => {
  const { cwd, write, verify, entry, files } = fixture(t);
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
    'components/canvas/sdc-discovery.json',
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
