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
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { basename, join, matchesGlob, sep } from 'node:path';

// Resolve Core in the installed starter, or in the kit for test fixtures.
const project = createRequire(join(process.cwd(), 'package.json'));
const core = createRequire(
  project.resolve('@emulsify/core/package.json', {
    paths: [process.cwd(), import.meta.dirname],
  }),
);
const { parse } = core('postcss');
const parseValue = core('postcss-value-parser');
const source = 'src/components';
const optional = ['teaser', 'stats-group'].some((id) =>
  existsSync(join(source, id, id + '.js')),
);
const omitted = new Set();
if (optional) {
  const { resolveActiveSkin, listSkins } = await import(
    pathToFileURL(project.resolve('@emulsify/core/skins'))
  );
  const { name } = resolveActiveSkin();
  const parents = new Map(listSkins().map((skin) => [skin.name, skin.extends]));
  let owner = name;
  while (parents.get(owner)) owner = parents.get(owner);
  if (owner !== 'air') omitted.add('teaser/teaser.js');
  if (name === 'none') omitted.add('stats-group/stats-group.js');
}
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
    if (omitted.has(output)) {
      assert.ok(
        !existsSync(join('components', output)),
        'Unexpected ' + output,
      );
      assert.ok(
        !readFileSync(join('components', schema), 'utf8').includes(
          basename(output),
        ),
        'Unexpected library override for ' + output,
      );
      continue;
    }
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

// Core excludes React source, generated types and MDX from both output trees.
const sourceOnly = /\.(?:component\.jsx|stories\.jsx|types\.d\.ts|mdx)$/iu;

// Include nested Twig partials and owned assets, excluding Storybook fixtures.
for (const file of globSync('*/**/*', { cwd: source })) {
  if (
    /\.(?:js|scss)$/iu.test(file) ||
    sourceOnly.test(file) ||
    storybookOnly('components', file)
  )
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
      !parts.includes('src') && !sourceOnly.test(file),
      `Source in output: ${output}`,
    );
    const root = directory === 'dist' ? parts.shift() : 'components';
    if (root === 'storybook') {
      if (!lstatSync(output).isFile()) continue;
      assert.ok(
        (roots.has(parts[0]) && /\.(css|js)(\.map)?$/u.test(file)) ||
          /^assets\/images\/(?:example\/.*\.(?:webp|svg)|logo-text-white\.svg)$/u.test(
            parts.join('/'),
          ),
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

// Lightning CSS can lower light-dark() to two adjacent var() fallbacks.
// Without the generated switches both colors apply and invalidate the value.
const missing = [];
for (const file of globSync([
  'components/**/*.css',
  'dist/**/*.css',
  '.out/**/*.css',
])) {
  const css = readFileSync(file, 'utf8');
  if (!css.includes('--lightningcss-')) continue;
  const declared = new Set();
  const referenced = new Set();
  parse(css, { from: file }).walkDecls(({ prop, value }) => {
    if (prop.startsWith('--lightningcss-')) declared.add(prop);
    if (!value.includes('--lightningcss-')) return;
    parseValue(value).walk(({ type, value: fn, nodes }) => {
      if (type !== 'function' || fn.toLowerCase() !== 'var') return;
      const name = nodes.find((part) => part.type === 'word')?.value;
      if (name?.startsWith('--lightningcss-')) referenced.add(name);
    });
  });
  for (const name of referenced.difference(declared)) {
    missing.push(`${file}: undefined ${name}`);
  }
}
assert.ok(!missing.length, missing.join('\n'));
console.log(
  `Verified ${schemas.length} single-directory components in components/.`,
);
