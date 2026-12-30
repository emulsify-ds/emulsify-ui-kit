/**
 * @file Check that each optional install has its own complete set of imports.
 */
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { basename, dirname, join, normalize, relative } from 'node:path';
import test from 'node:test';
import { manifestFiles } from './cli/extra-files.mjs';
import {
  javascriptPattern,
  moduleSources,
  parseJavaScript,
  scanSassImports,
  stylesheetPattern,
} from './npm-package-imports.mjs';
import { getComponentEntries } from './npm-package-policy.mjs';
import { twigExpressions, twigIncludeReferences } from './twig-portability.mjs';

const root = join(import.meta.dirname, '..');
const read = (file) => readFileSync(join(root, file), 'utf8');
const manifest = JSON.parse(read('system.emulsify.json'));

const filesOf = (entry) => new Set(manifestFiles(root, entry).keys());

function* references(file, source) {
  if (file.endsWith('.twig')) {
    yield* twigIncludeReferences(source, { requiredOnly: true });
    for (const { tag, tokens } of twigExpressions(source)) {
      if (
        ['extends', 'use', 'import', 'from'].includes(tag) &&
        /^['"]/.test(tokens[0])
      ) {
        yield tokens[0].slice(1, -1);
      }
    }
  } else if (stylesheetPattern.test(file)) {
    for (const { type, specifier, resolved } of scanSassImports(source, file, {
      root,
    })) {
      if (type !== 'local' || /^(sass|emulsify-skin):/.test(specifier))
        continue;
      yield resolved ? '/' + relative(root, resolved) : specifier;
    }
  } else {
    if (file.endsWith('.mdx')) {
      // Only top-level module statements, never code samples in the guide.
      source =
        source
          .replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1\s*$/gm, '')
          .match(/^(?:import\s|export\s+(?=[{*]))[^;]*?['"][^'"\n]+['"].*$/gm)
          ?.join('\n') ?? '';
    }
    // The parser includes literal import() and re-exports, but not optional Vite globs.
    yield* moduleSources(parseJavaScript(source, file));
  }
}

function checkExtras(variant, readSource = read) {
  const roots = new Map(
    variant.structureImplementations.map(({ name, directory }) => [
      '@' + name,
      directory,
    ]),
  );
  const components = getComponentEntries(variant);
  const ids = new Map(
    components.map(({ directory }) => [
      manifest.name + ':' + basename(directory),
      join(directory, basename(directory) + '.twig'),
    ]),
  );
  const general = filesOf(variant);
  const extras = variant.extras.items.map((item) => ({
    ...item,
    paths: filesOf(item),
  }));
  const sources = new Set(general);
  for (const { paths, dependency = [] } of extras) {
    for (const name of dependency)
      assert.ok(
        components.some(({ entry }) => entry.name === name),
        name,
      );
    for (const file of paths) {
      general.delete(file);
      sources.add(file);
    }
  }
  // Any component can be installed without tools, including the Icon story.
  for (const file of filesOf({
    directories: components.map(({ directory }) => ({ path: directory })),
  }))
    sources.add(file);

  function resolve(file, specifier) {
    const [path] = specifier.split(/[?#]/);
    if (path.startsWith(manifest.name + ':')) return ids.get(path) ?? path;
    const [alias, ...parts] = path.split('/');
    let target;
    if (roots.has(alias)) target = join(roots.get(alias), ...parts);
    else if (path.startsWith('/')) target = normalize(path.slice(1));
    else if (
      path.startsWith('.') ||
      file.endsWith('.twig') ||
      stylesheetPattern.test(file)
    )
      target = join(dirname(file), path);
    else return null; // A package or a virtual module.
    return (
      [target, target + '.js', join(target, 'index.js')].find((candidate) =>
        sources.has(candidate),
      ) ?? target
    );
  }

  const issues = [];
  for (const file of sources) {
    if (
      !javascriptPattern.test(file) &&
      !stylesheetPattern.test(file) &&
      !/\.(twig|mdx)$/.test(file)
    )
      continue;
    const owners = extras.filter(({ paths }) => paths.has(file));
    for (const specifier of references(file, readSource(file))) {
      if (!specifier) continue;
      const target = resolve(file, specifier);
      if (!target) continue;
      // A skin module can be absent even inside a shared source directory.
      const skinModule = target
        .split('/')
        .includes(variant.skins.moduleDirectory);
      if (!skinModule && general.has(target)) continue;
      if (!owners.length && extras.some(({ paths }) => paths.has(target))) {
        issues.push(file + ' requires optional file ' + target);
      }
      // A shared helper must work when each owner is selected alone.
      for (const { name, paths, dependency = [] } of owners) {
        if (paths.has(target)) continue;
        if (
          !skinModule &&
          sources.has(target) &&
          components.some(
            ({ entry, directory }) =>
              dependency.includes(entry.name) &&
              target.startsWith(directory + '/'),
          )
        )
          continue;
        issues.push(name + ': ' + file + ' requires undeclared ' + target);
      }
    }
  }
  return issues;
}

test('general files and each extra can be installed independently', () => {
  for (const variant of manifest.variants)
    assert.deepEqual(checkExtras(variant), []);
});

test('imports cannot make a tool mandatory or require another tool or component', () => {
  // Simulate edits without changing any kit files. Include a guide in the
  // general copy to exercise MDX alongside the installed source formats.
  const guide = 'src/storybook/guides/GettingStarted.mdx';
  const variant = structuredClone(manifest.variants[0]);
  variant.files.push({ path: guide });
  const edits = {
    'src/util/behaviors.js': "export * from './skin-builder.js';",
    [guide]: "import '../../util/colorway-builder.js'; // required",
    'src/base/icons/sb-icons.scss': "@use './sb-material-symbols';",
    'src/base/icons/icons.twig':
      "{% include '@base/icons/material-symbols.twig' %}",
    'src/base/icons/material-symbols.twig':
      "{{ include('emulsify-ui-kit:hero') }}",
    // Only one owner can load this module. The other must still fail.
    'src/util/zip-store.js': "import './skin-builder.js';",
  };
  assert.deepEqual(checkExtras(variant, (file) => edits[file] ?? '').sort(), [
    'colorway-builder: src/util/zip-store.js requires undeclared src/util/skin-builder.js',
    'icon-browser: src/base/icons/material-symbols.twig requires undeclared src/components/hero/hero.twig',
    'src/base/icons/icons.twig requires optional file src/base/icons/material-symbols.twig',
    'src/base/icons/sb-icons.scss requires optional file src/base/icons/sb-material-symbols.scss',
    guide + ' requires optional file src/util/colorway-builder.js',
    'src/util/behaviors.js requires optional file src/util/skin-builder.js',
  ]);
});

test('only the documented guides install, each with its own example', () => {
  const directory = 'src/storybook/guides/';
  const pages = new Set([
    ...globSync(directory + 'patterns/*.mdx', { cwd: root }),
    directory + 'Theming.mdx',
    directory + 'Placement.mdx',
  ]);
  const readme = read('README.md');
  const { extras, structureImplementations } = manifest.variants[0];
  const project = JSON.parse(read('project.emulsify.json'));
  const examples = ({ name }) => name === 'examples';
  assert.deepEqual(
    structureImplementations.find(examples),
    project.variant.structureImplementations.find(examples),
  );
  for (const item of extras.items.filter(({ group }) => group === 'guides')) {
    const files = [...filesOf(item)];
    const docs = files.filter((path) => path.endsWith('.mdx'));
    assert.equal(docs.length, 1, item.name);
    assert.ok(pages.delete(docs[0]), docs[0]);
    assert.ok(readme.includes('| `' + item.name + '` |'), item.name);
    if (docs[0].includes('/patterns/')) {
      const story = item.name.replace(/-guide$/u, '.stories.js');
      assert.ok(files.includes(directory + 'patterns/' + story), story);
    }
  }
  assert.deepEqual([...pages], []);
});

test('a guide must own its shared canvas and declare its example dependencies', () => {
  const variant = structuredClone(manifest.variants[0]);
  const guide = variant.extras.items.find(
    ({ name }) => name === 'actions-guide',
  );
  const directory = 'src/storybook/guides/patterns/';
  const canvas = directory + 'PatternCanvas.component.js';
  guide.files = guide.files.filter(({ path }) => path !== canvas);
  guide.dependency = guide.dependency.filter((name) => name !== 'tooltip');

  const issues = checkExtras(variant);
  assert.ok(
    issues.includes(
      'actions-guide: ' +
        directory +
        'Actions.mdx requires undeclared ' +
        canvas,
    ),
  );
  assert.ok(
    issues.includes(
      'actions-guide: ' +
        directory +
        'actions.stories.js requires undeclared src/components/tooltip/tooltip.js',
    ),
  );
});

test('optional globs and includes leave adjacent required imports visible', () => {
  assert.deepEqual(
    [
      ...references(
        'story.js',
        "import.meta.glob('./optional.js'); import './required.js';",
      ),
    ],
    ['./required.js'],
  );
  const source = `
    {% include 'one.twig' ignore missing %}
    {{ include('two.twig', ignore_missing = true) }}
    {{ include('required.twig', { child: include('three.twig', {}, {ignore_missing: true}) }) }}
  `;
  assert.deepEqual([...references('preview.twig', source)], ['required.twig']);
});
