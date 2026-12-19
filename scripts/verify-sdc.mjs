/**
 * @file Check a Drupal build from the kit or an installed starter's root.
 */

import assert from 'node:assert/strict';
import {
  existsSync,
  globSync,
  lstatSync,
  readdirSync,
  readFileSync,
} from 'node:fs';
import { basename, join, matchesGlob, sep } from 'node:path';

const { variant } = JSON.parse(readFileSync('project.emulsify.json', 'utf8'));
const roots = new Map(
  variant.structureImplementations.map(({ name, storybook }) => [
    name,
    storybook,
  ]),
);

function storybookOnly(root, path) {
  const patterns = roots.get(root);
  return (
    /^(sb|cl)-/u.test(basename(path)) ||
    patterns === true ||
    (Array.isArray(patterns) &&
      patterns.some((pattern) => matchesGlob(path, pattern)))
  );
}

const source = 'src/components';
const suffix = '.component.yml';
const pattern = `**/*${suffix}`;
const schemas = globSync(pattern, { cwd: source }).sort();
assert.ok(schemas.length, `No component schemas in ${source}`);
assert.ok(
  lstatSync('components', { throwIfNoEntry: false })?.isDirectory(),
  'Build a real components/ directory before checking Drupal SDCs',
);
assert.deepEqual(
  globSync(pattern, { cwd: 'components' }).sort(),
  schemas,
  'Built schemas must match the installed component paths',
);

function requireFile(relativePath, directory = 'components') {
  const file = join(directory, relativePath);
  const stat = lstatSync(file, { throwIfNoEntry: false });
  assert.ok(stat?.isFile() && stat.size, `Missing or empty ${file}`);
}

for (const schema of schemas) {
  const entry = schema.slice(0, -suffix.length);
  requireFile(`${entry}.twig`);
  for (const extension of ['css', 'js']) {
    const output = `${entry}.${extension}`;
    if (
      existsSync(join(source, output)) ||
      (extension === 'css' && existsSync(join(source, `${entry}.scss`)))
    ) {
      requireFile(output);
    }
    const split = join('dist', extension, output);
    assert.ok(
      !existsSync(split),
      `Unexpected split component output at ${split}`,
    );
  }
}

// Include nested Twig partials and owned assets, excluding Storybook fixtures.
for (const file of globSync('*/**/*', { cwd: source })) {
  if (/\.(?:js|scss|mdx)$/iu.test(file) || storybookOnly('components', file))
    continue;
  if (lstatSync(join(source, file)).isFile()) requireFile(file);
}

// Core records interrupted mirrors in watch mode and in stock starters.
const directories = ['assets', 'base', 'layout', 'storybook'];
for (const entry of readdirSync('dist', { withFileTypes: true })) {
  if (entry.name === '.emulsify-mirror-state.json' && entry.isFile()) continue;
  assert.ok(
    entry.isDirectory() && directories.includes(entry.name),
    `Unexpected dist/${entry.name}`,
  );
}
for (const directory of directories) {
  assert.ok(
    readdirSync(join('dist', directory)).length,
    `Empty dist/${directory}`,
  );
}
for (const file of [
  'base/base.css',
  'base/normalize.LICENSE.md',
  'base/_colorways.twig',
  'base/_status.twig',
  'base/_url.twig',
  'layout/layout.css',
  'layout/container/container.js',
  'layout/container/container.twig',
  'layout/grid/grid.twig',
  'layout/placeholder/placeholder.twig',
])
  requireFile(file, 'dist');

for (const directory of ['dist', 'components']) {
  for (const file of readdirSync(directory, { recursive: true })) {
    const parts = file.split(sep);
    const output = join(directory, file);
    assert.ok(
      !parts.includes('src') && !/\.mdx$/iu.test(file),
      `Source in output: ${output}`,
    );
    const root = directory === 'dist' ? parts.shift() : 'components';
    if (root === 'storybook') {
      if (!lstatSync(output).isFile()) continue;
      assert.ok(
        roots.has(parts[0]) && /\.(css|js)(\.map)?$/u.test(file),
        `Unexpected Storybook output: ${output}`,
      );
      continue;
    }
    const path = parts.join('/');
    assert.ok(
      !storybookOnly(root, path) &&
        !storybookOnly(root, path.replace(/\.css$/u, '.scss')),
      `Storybook file in application: ${output}`,
    );
  }
}
console.log(
  `Verified ${schemas.length} single-directory components in components/.`,
);
