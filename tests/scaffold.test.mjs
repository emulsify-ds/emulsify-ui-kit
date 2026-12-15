/**
 * @file Checks that scaffolded components meet the contract after placeholders are replaced.
 */

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

const root = resolve(import.meta.dirname, '..');
const marker = 'TODO(scaffold): ';

function runNode(cwd, args, status = 0) {
  const env = { ...process.env };
  // Start a fresh test runner for the scratch project.
  delete env.NODE_TEST_CONTEXT;
  const result = spawnSync(process.execPath, args, {
    cwd,
    env,
    encoding: 'utf8',
  });
  assert.ifError(result.error);
  assert.equal(result.status, status, result.stdout + result.stderr);
  return result.stdout;
}

test('new components meet the contract after replacing scaffold placeholders', async (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'emulsify-scaffold-contract-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const path of [
    'assets/air',
    'assets/fonts',
    'assets/textures',
    'src',
    'tests',
    'config',
    'scripts',
    'docs',
    'package.json',
    'project.emulsify.json',
    'system.emulsify.json',
  ]) {
    cpSync(join(root, path), join(cwd, path), { recursive: true });
  }
  symlinkSync(join(root, 'node_modules'), join(cwd, 'node_modules'), 'dir');
  const path = 'src/skins/second';
  const extraSkin = {
    name: 'second',
    label: 'Second',
    description: 'Additional skin for scaffold tests.',
    extends: 'classic',
  };
  mkdirSync(join(cwd, path));
  writeFileSync(
    join(cwd, path, 'skin.json'),
    JSON.stringify({
      ...extraSkin,
      assets: [],
      hooks: [],
    }),
  );
  const manifestPath = join(cwd, 'system.emulsify.json');
  const system = JSON.parse(readFileSync(manifestPath, 'utf8'));
  for (const variant of system.variants) {
    variant.skins.items.push({
      ...extraSkin,
      path,
      destinationPath: path,
      assets: { directories: [] },
    });
  }
  writeFileSync(manifestPath, JSON.stringify(system));

  const contract = [
    '--test',
    '--test-reporter=tap',
    // The scratch system grows with each scaffold. Check its indexes for
    // agreement while the repository contract checks the published size.
    '--test-skip-pattern=the published component summary fits its size budget',
    'tests/contract.test.mjs',
    'tests/components-index.test.mjs',
  ];
  const variants = [
    { component: 'scaffold-plain' },
    { component: 'scaffold-section', flag: '--section' },
    { component: 'scaffold-behavior', flag: '--behavior' },
    {
      component: 'scaffold-navigation',
      parent: 'navigation',
      group: 'Components/Navigation',
      flag: '--behavior',
    },
    {
      component: 'scaffold-form',
      parent: 'forms',
      group: 'Components/Forms',
      flag: '--section',
    },
  ];
  for (const { component, parent, group = 'Components', flag } of variants) {
    const componentPath = parent ? `${parent}/${component}` : component;
    await t.test(componentPath, () => {
      runNode(cwd, [
        'scripts/new-component.mjs',
        componentPath,
        ...(flag ? [flag] : []),
      ]);
      const componentDirectory = join(cwd, 'src/components', componentPath);
      const tests = `tests/components/${componentPath}/${component}.test.js`;
      const story = readFileSync(
        join(componentDirectory, component + '.stories.js'),
        'utf8',
      );
      assert.match(story, /context: storybookContainerContext/u);
      assert.doesNotMatch(story, /ThemeControls|\btheme(?:Variation)?\b/u);
      if (flag === '--section') {
        const block = component.replaceAll('-', '_');
        const read = (suffix) =>
          readFileSync(join(componentDirectory, component + suffix), 'utf8');
        for (const key of ['colorway', 'colorway__variation']) {
          assert.ok(read('.component.yml').includes(`${block}__${key}:`));
          assert.ok(
            read('.twig').includes(`container__${key}: ${block}__${key}`),
          );
          assert.ok(read('.stories.js').includes(`${block}__${key}:`));
        }
      }
      const files = new Set();
      for (const filename of readdirSync(componentDirectory)) {
        const path = join(componentDirectory, filename);
        const text = readFileSync(path, 'utf8');
        if (text.includes(marker)) files.add(filename);
      }
      assert.deepEqual(
        files,
        new Set([
          `${component}.component.yml`,
          `${component}.docs.js`,
          `${component}.twig`,
          ...(flag === '--behavior' ? [`${component}.js`] : []),
        ]),
      );

      const failures = runNode(cwd, contract, 1);
      assert.deepEqual(
        [...failures.matchAll(/^not ok \d+ - (.+)$/gm)].map(([, name]) => name),
        [`component contract: ${componentPath}`],
        failures,
      );
      const reportedFiles = [
        ...failures.matchAll(
          /^\s+([^\s:]+): replace TODO\(scaffold\) placeholder text$/gm,
        ),
      ].map(([, filename]) => filename);
      assert.deepEqual(new Set(reportedFiles), files, failures);
      assert.match(failures, new RegExp(`actual: ${files.size}\\b`));

      for (const filename of files) {
        const path = join(componentDirectory, filename);
        const text = readFileSync(path, 'utf8').replaceAll(marker, '');
        writeFileSync(path, text);
      }
      runNode(cwd, ['scripts/components-index.mjs']);
      runNode(cwd, contract);
      const index = JSON.parse(
        readFileSync(join(cwd, 'src/components/components.json'), 'utf8'),
      );
      const entry = index.components.find(({ name }) => name === component);
      assert.equal(entry.path, `src/components/${componentPath}`);
      assert.equal(entry.group, group);
      assert.deepEqual(entry.includes, parent === 'navigation' ? ['base'] : []);
      const stylesheet = (file) =>
        readFileSync(join(componentDirectory, file), 'utf8');
      const baseImport = `@use '${parent ? '../../..' : '../..'}/base' as *;`;
      assert.equal(
        stylesheet(`${component}.scss`),
        `@use '${component}-structure';\n@use '${component}-skin';\n`,
      );
      assert.ok(
        stylesheet(`_${component}-structure.scss`).startsWith(
          `${baseImport}\n\n@include structure {\n`,
        ),
      );
      assert.equal(
        stylesheet(`_${component}-skin.scss`),
        `// The active skin styles ${entry.title}.\n@forward 'emulsify-skin:components/${componentPath}/${component}-skin';\n`,
      );
      for (const skin of ['air', 'classic', 'second']) {
        assert.equal(
          readFileSync(
            join(
              cwd,
              'src/skins',
              skin,
              'components',
              componentPath,
              `_${component}-skin.scss`,
            ),
            'utf8',
          ),
          `// Add the skin styles for ${entry.title} here.\n`,
        );
      }
      const manifest = JSON.parse(
        readFileSync(join(cwd, 'system.emulsify.json'), 'utf8'),
      );
      const installed = manifest.variants
        .flatMap(({ components }) => components)
        .find(({ name }) => name === componentPath);
      assert.deepEqual(
        installed.dependency,
        parent === 'navigation' ? ['navigation/base'] : [],
      );
      runNode(cwd, [
        '--experimental-vm-modules',
        'node_modules/jest/bin/jest.js',
        '--config',
        'config/jest.config.js',
        '--runInBand',
        '--runTestsByPath',
        'tests/util/story-conventions.test.js',
        tests,
        '--testNamePattern',
        `src/components/${componentPath}/|keeps caller attributes`,
      ]);
    });
  }
});
