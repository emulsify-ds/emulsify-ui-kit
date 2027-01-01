/**
 * @file Check runtime dependencies and the imports available to each install.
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

function filesOf(entry, installedSources) {
  const files = manifestFiles(root, entry);
  if (!installedSources) return new Set(files.keys());
  for (const [source, destination] of files)
    installedSources.set(destination, source);
  return new Set(files.values());
}

function* references(file, source, requiredOnly = true) {
  if (file.endsWith('.twig')) {
    yield* twigIncludeReferences(source, { requiredOnly });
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

function installSources(variant, installedSources) {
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
  const general = filesOf(variant, installedSources);
  const extras = variant.extras.items.map((item) => ({
    ...item,
    paths: filesOf(item, installedSources),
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
      if (file.endsWith('.component.yml')) {
        const name = basename(file, '.component.yml');
        ids.set(
          manifest.name + ':' + name,
          join(dirname(file), name + '.twig'),
        );
      }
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

  return { components, general, extras, sources, resolve };
}

function checkExtras(variant, readSource = read, { installed = false } = {}) {
  // Validate imports from both locations when the CLI relocates an extra.
  const installedSources = installed ? new Map() : undefined;
  const { components, general, extras, sources, resolve } = installSources(
    variant,
    installedSources,
  );
  const issues = [];
  for (const file of sources) {
    if (
      !javascriptPattern.test(file) &&
      !stylesheetPattern.test(file) &&
      !/\.(twig|mdx)$/.test(file)
    )
      continue;
    const owners = extras.filter(({ paths }) => paths.has(file));
    const source = readSource(installedSources?.get(file) ?? file);
    for (const specifier of references(file, source)) {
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

// The CLI copies a whole directory, including any nested components. A file
// belongs to its closest component, but its imports also travel with the parent.
function runtimeIssues(variant, readSource = read) {
  const { components, sources, resolve } = installSources(variant);
  components.sort((a, b) => b.directory.length - a.directory.length);
  const contains = (component, file) =>
    file.startsWith(component.directory + '/');
  const issues = [];
  for (const component of components) {
    const { name, dependency } = component.entry;
    const used = new Map();
    for (const file of sources) {
      if (!contains(component, file)) continue;
      if (
        file.includes('/examples/') ||
        /\.(stories|docs|test|spec)\./.test(file) ||
        basename(file).startsWith('sb-')
      )
        continue;
      if (
        !file.endsWith('.twig') &&
        !javascriptPattern.test(file) &&
        !stylesheetPattern.test(file)
      )
        continue;
      // Optional runtime includes still provide functionality (e.g. Tooltip
      // in Action Menu). Optional preview imports never add a dependency.
      for (const specifier of references(file, readSource(file), false)) {
        const target = resolve(file, specifier);
        if (!target || contains(component, target)) continue;
        const owner = components.find((entry) => contains(entry, target));
        if (owner) used.set(owner.entry.name, file);
      }
    }
    for (const [target, file] of used) {
      if (!dependency.includes(target))
        issues.push(`${name}: missing ${target} used by ${file}`);
    }
    for (const target of dependency) {
      if (!used.has(target))
        issues.push(`${name}: unused runtime dependency ${target}`);
    }
  }
  return issues;
}

test('Base, Layout and standalone previews need no extra components', () => {
  const { components, sources, general, resolve } = installSources(
    manifest.variants[0],
  );
  const entries = new Map(
    components.map(({ entry, directory }) => [
      entry.name,
      { entry, directory },
    ]),
  );
  const issues = new Set();
  for (const { entry } of components) {
    assert.ok(!entry.required, entry.name + ' must be optional');
    const names = new Set([entry.name]);
    for (const name of names) {
      for (const dependency of entries.get(name).entry.dependency)
        names.add(dependency);
    }
    entries.get(entry.name).installed = Array.from(
      names,
      (name) => entries.get(name).directory + '/',
    );
  }
  for (const file of sources) {
    if (!/\.(js|twig|scss)$/.test(file) || file.endsWith('.test.js')) continue;
    // Check both a nested component on its own and its parent folder.
    const installs = general.has(file)
      ? [[]]
      : [...entries.values()]
          .filter(({ directory }) => file.startsWith(directory + '/'))
          .map(({ installed }) => installed);
    if (!installs.length) continue;
    for (const specifier of references(file, read(file))) {
      const target = resolve(file, specifier);
      if (!target?.startsWith('src/components/') || general.has(target))
        continue;
      if (
        installs.some((paths) => !paths.some((path) => target.startsWith(path)))
      ) {
        issues.add(file + ' requires unavailable ' + target);
      }
    }
  }
  assert.deepEqual([...issues], []);
});

test('component dependencies match runtime Twig, Sass and JavaScript imports', () => {
  for (const variant of manifest.variants)
    assert.deepEqual(runtimeIssues(variant), []);
});

test('nested components travel with their parent, preview imports do not', () => {
  const variant = structuredClone(manifest.variants[0]);
  const edits = {
    'src/components/forms/search/search.twig':
      "{{ include('emulsify-ui-kit:table') }}",
    'src/components/cta/cta.js': "import '../table/table.js';",
    'src/components/cta/cta.scss': "@use '../heading/heading-structure';",
    'src/components/cta/cta.stories.js': "import '../accordion/accordion.js';",
  };
  variant.components
    .find(({ name }) => name === 'cta')
    .dependency.push('accordion');
  const issues = runtimeIssues(variant, (file) =>
    edits[file] ? read(file) + '\n' + edits[file] : read(file),
  );
  assert.deepEqual(issues.sort(), [
    'cta: missing heading used by src/components/cta/cta.scss',
    'cta: missing table used by src/components/cta/cta.js',
    'cta: unused runtime dependency accordion',
    'forms/search: missing table used by src/components/forms/search/search.twig',
    'forms: missing table used by src/components/forms/search/search.twig',
  ]);
});

test('general files and each extra can be installed independently', () => {
  for (const variant of manifest.variants) {
    assert.deepEqual(checkExtras(variant), []);
    assert.deepEqual(checkExtras(variant, read, { installed: true }), []);
  }
});

test('the Canvas extra owns its sources and preserves installed paths', () => {
  const path = 'src/integrations/drupal-canvas';
  const destinationPath = 'src/components/canvas';
  const expected = manifestFiles(root, {
    directories: [{ path, destinationPath }],
  });
  const paths = new Set(expected.keys());
  for (const variant of manifest.variants) {
    const { extras } = variant;
    const canvas = extras.items.find(({ name }) => name === 'canvas');
    assert.equal(canvas?.group, 'page-building');
    assert.ok(extras.groups.some(({ name }) => name === canvas.group));
    assert.deepEqual(manifestFiles(root, canvas), expected);
    assert.ok(paths.isDisjointFrom(filesOf(variant)));
    for (const item of extras.items) {
      if (item !== canvas)
        assert.ok(paths.isDisjointFrom(filesOf(item)), item.name);
    }
  }
});

test('a relative import in an extra must survive installation', () => {
  const variant = manifest.variants[0];
  const directory = 'integrations/drupal-canvas';
  const story = 'canvas-card-grid/canvas-card-grid.stories.js';
  const card = 'canvas-card/canvas-card.twig';
  const source = (file) =>
    file === `src/${directory}/${story}`
      ? `import card from '../../../${directory}/${card}';`
      : '';
  assert.deepEqual(checkExtras(variant, source), []);
  assert.deepEqual(checkExtras(variant, source, { installed: true }), [
    `canvas: src/components/canvas/${story} requires undeclared src/${directory}/${card}`,
  ]);
});

test('imports cannot make an extra mandatory or require another extra or component', () => {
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
      "{{ include('emulsify-ui-kit:canvas-callout') }}",
    'src/base/typography/link-underlines.twig':
      "{% include '@base/icons/material-symbols.twig' %}",
    'src/base/icons/material-symbols.twig':
      "{{ include('emulsify-ui-kit:hero') }}",
    // Only one owner can load this module. The other must still fail.
    'src/util/zip-store.js': "import './skin-builder.js';",
  };
  assert.deepEqual(checkExtras(variant, (file) => edits[file] ?? '').sort(), [
    'colorway-builder: src/util/zip-store.js requires undeclared src/util/skin-builder.js',
    'icon-browser: src/base/icons/material-symbols.twig requires undeclared src/components/hero/hero.twig',
    'src/base/icons/icons.twig requires optional file src/integrations/drupal-canvas/canvas-callout/canvas-callout.twig',
    'src/base/icons/sb-icons.scss requires optional file src/base/icons/sb-material-symbols.scss',
    'src/base/typography/link-underlines.twig requires optional file src/base/icons/material-symbols.twig',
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
  const installation = read('docs/existing-projects.md');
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
    assert.ok(installation.includes('| `' + item.name + '` |'), item.name);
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
