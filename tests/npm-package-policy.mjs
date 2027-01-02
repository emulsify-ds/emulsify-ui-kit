/**
 * @file Validates component package usage against the system and package manifests.
 */

import { basename, dirname, join, normalize } from 'node:path/posix';
import semver from 'semver';
import { javascriptPattern } from './npm-package-imports.mjs';

const packageName = /^(?:@[a-z0-9][a-z0-9._~-]*\/)?[a-z0-9][a-z0-9._~-]*$/u;
const tokenScript = 'src/tokens/build-tokens.mjs';
const reactPackages = new Set(['react', 'react-dom']);
// These dependencies belong to the project's Storybook setup. Keep them
// scoped to their entry points, separate from deployed component packages.
const kit = 'config/emulsify-core/storybook/kit';
const previewModules = ['storybook/preview-api', 'virtual:emulsify-skins'];
const storybookImports = new Map([
  ['src/util/storybookCta.js', ['storybook/preview-api']],
  [`${kit}/main.js`, ['node:url']],
  [
    `${kit}/preview.js`,
    [
      ...previewModules,
      'react',
      // once 1.0.1 has an invalid package export for Vite.
      '../../../../node_modules/@drupal/once/src/once.js',
    ],
  ],
  [`${kit}/colorway-toolbar/preview.js`, previewModules],
  [
    `${kit}/colorway-toolbar/manager.js`,
    [
      'react',
      'react-dom',
      'storybook/manager-api',
      'storybook/theming/emotion',
    ],
  ],
]);
const isMapping = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const isInside = (file, directory) => file.startsWith(`${directory}/`);
const mappings = (value) =>
  Array.isArray(value) ? value.filter(isMapping) : [];

export function getComponentEntries(variant) {
  const structures = new Map(
    mappings(variant.structureImplementations)
      .filter(({ directory }) => typeof directory === 'string')
      .map(({ name, directory }) => [name, directory]),
  );
  return mappings(variant.components).map((entry) => ({
    entry,
    directory:
      typeof entry.name === 'string' && structures.has(entry.structure)
        ? join(structures.get(entry.structure), entry.name)
        : null,
    packages: isMapping(entry.npmDependencies) ? entry.npmDependencies : {},
  }));
}

function checkDeclarationLocations(manifest, variants, issues) {
  const allowed = new Set(
    variants.flatMap(({ components }) => mappings(components)),
  );
  function visit(value, path) {
    if (!value || typeof value !== 'object') return;
    if (Object.hasOwn(value, 'npmDependencies') && !allowed.has(value)) {
      issues.push(
        `${path}: npmDependencies is allowed only on component entries`,
      );
    }
    for (const [key, child] of Object.entries(value)) {
      visit(child, `${path}.${key}`);
    }
  }
  visit(manifest, 'system.emulsify.json');
}

function mentionsPackage(source, name) {
  const namePattern = RegExp.escape(name);
  return new RegExp(
    `(?<![a-z0-9._~@/-])${namePattern}(?![a-z0-9_~@-]|\\.[a-z0-9_~@-])`,
    'u',
  ).test(source);
}

function checkDeclarations(
  components,
  packageJson,
  packageImports,
  docsUsage,
  issues,
) {
  const declarations = new Map();
  for (const { entry, directory, packages } of components) {
    if (
      Object.hasOwn(entry, 'npmDependencies') &&
      !isMapping(entry.npmDependencies)
    ) {
      issues.push(`${entry.name}: npmDependencies must be an object`);
    }
    for (const [name, range] of Object.entries(packages)) {
      if (reactPackages.has(name)) {
        issues.push(`${entry.name}: keep ${name} in the React extra setup`);
        continue;
      }
      if (name.length > 214 || !packageName.test(name)) {
        issues.push(
          `${entry.name}: invalid npm package name ${JSON.stringify(name)}`,
        );
        continue;
      }
      if (
        typeof range !== 'string' ||
        !range.trim() ||
        !semver.validRange(range)
      ) {
        issues.push(`${entry.name}: invalid semver range for ${name}`);
        continue;
      }

      if (!declarations.has(name)) declarations.set(name, []);
      declarations.get(name).push({ component: entry.name, range });

      if (!directory) continue;
      if (
        !packageImports.some(
          (imported) =>
            imported.name === name && isInside(imported.file, directory),
        )
      ) {
        issues.push(
          `${entry.name}: unused npmDependencies declaration for ${name}`,
        );
      }
      const docsFile = join(directory, `${basename(directory)}.docs.js`);
      if (!mentionsPackage(docsUsage.get(docsFile) ?? '', name)) {
        issues.push(`${docsFile}: name ${name} in the Integration section`);
      }
    }
  }

  for (const [name, requirements] of declarations) {
    let effectiveRange = requirements[0].range;
    let conflict = false;
    for (const [index, { component, range }] of requirements.entries()) {
      for (const previous of requirements.slice(0, index)) {
        if (
          !semver.subset(range, previous.range) &&
          !semver.subset(previous.range, range)
        ) {
          issues.push(
            `${component}: ${name} range ${range} conflicts with ${previous.range} on ${previous.component}`,
          );
          conflict = true;
        }
      }
      if (semver.subset(range, effectiveRange)) effectiveRange = range;
    }
    if (!conflict && packageJson.dependencies?.[name] !== effectiveRange) {
      issues.push(
        `package.json: dependencies must list ${name} with the exact range ${effectiveRange}`,
      );
    }
  }
}

const utilDirectory = 'src/util';
const storybookUtilFiles = new Set([
  '_copy-usage.twig',
  '_token-groups.twig',
  '_token-story.twig',
  'argsFromSchema.js',
  'component-docs.js',
  'copy-usage.js',
  'material-symbols-browser.js',
  'motion-demo.js',
  'skin-builder.js',
  'colorway-builder.js',
  'token-story.js',
]);
const moduleExtensions = [
  '.mjs',
  '.js',
  '.mts',
  '.ts',
  '.jsx',
  '.tsx',
  '.json',
];

function isStorybookModule(file) {
  return (
    isInside(file, 'src/storybook') ||
    isInside(file, 'config/emulsify-core/storybook') ||
    isInside(file, 'src/util/material-symbols') ||
    /\.(?:stories|docs?)\.[^./]+$/.test(file) ||
    (isInside(file, utilDirectory) &&
      (basename(file).startsWith('storybook') ||
        storybookUtilFiles.has(basename(file))))
  );
}

function localModulePath(file, specifier, sourceFiles) {
  const path = specifier.replaceAll('\\', '/').split(/[?#]/, 1)[0];
  if (!/^(?:\.\.?\/|\/(?!\/))/.test(path)) return null;
  const target = path.startsWith('/')
    ? normalize(path).slice(1)
    : join(dirname(file), path);
  return (
    [
      target,
      ...moduleExtensions.map((extension) => `${target}${extension}`),
      ...moduleExtensions.map((extension) => join(target, `index${extension}`)),
    ].find((candidate) => sourceFiles.has(candidate)) ?? target
  );
}

function closestComponentDirectory(owners) {
  return owners.reduce(
    (closest, owner) =>
      owner.directory.length > closest.length ? owner.directory : closest,
    '',
  );
}

function checkRuntimeUtilImports(components, imports, sourceFiles, reactFiles) {
  const issues = [];
  const importsByFile = new Map();
  // These two module entries have a deployed chunk check in both CMS jobs.
  const light = 'src/util/pointer-light.js';
  const lightEntries = new Set([
    'src/components/hero/hero.js',
    'src/components/teaser/teaser.js',
  ]);
  const lightOwners = new Set();
  for (const { file, kind, type, specifier, lazy } of imports) {
    if (
      kind !== 'runtime' ||
      type !== 'local' ||
      !javascriptPattern.test(file)
    ) {
      continue;
    }
    const target = localModulePath(file, specifier, sourceFiles);
    if (!target) continue;
    if (target === light) {
      if (
        !lazy ||
        specifier !== '../../util/pointer-light.js' ||
        !lightEntries.has(file) ||
        lightOwners.has(dirname(file))
      ) {
        issues.push(
          `${file}: only Hero and Teaser may load pointer light, once each via import('../../util/pointer-light.js')`,
        );
      } else lightOwners.add(dirname(file));
    }
    if (!importsByFile.has(file)) importsByFile.set(file, new Set());
    importsByFile.get(file).add(target);
    if (
      isInside(file, utilDirectory) &&
      !isStorybookModule(file) &&
      isStorybookModule(target)
    ) {
      issues.push(
        `${file}: runtime util must not import Storybook-only module ${target}`,
      );
    }
  }

  const componentFiles = Map.groupBy(
    // React versions are not CMS entry points. Keep their edges in the graph
    // so any deployed script that imports them still gets checked.
    [...importsByFile.keys()].filter(
      (file) =>
        isInside(file, 'src/components') &&
        !(file.endsWith('.component.jsx') && reactFiles.has(file)),
    ),
    (file) =>
      closestComponentDirectory(
        components.filter(({ directory }) => isInside(file, directory)),
      ),
  );
  const importersByUtil = new Map();
  for (const [directory, files] of componentFiles) {
    if (!directory) continue;
    const dependencies = new Set(files);
    // Set iteration also visits the dependencies discovered during the walk.
    for (const file of dependencies) {
      for (const target of importsByFile.get(file) ?? [])
        dependencies.add(target);
      if (!isInside(file, utilDirectory)) continue;
      if (!importersByUtil.has(file)) importersByUtil.set(file, new Set());
      importersByUtil.get(file).add(directory);
    }
  }
  for (const [file, directories] of importersByUtil) {
    // Walk the full graph first. Third-party consumers and shared transitive
    // imports still fail, even if an entry used an approved dynamic import.
    if (file === light && directories.isSubsetOf(lightOwners)) continue;
    if (directories.size > 1) {
      issues.push(
        `${file}: runtime imports must stay in one component directory because Emulsify Core can emit shared ES modules (${[...directories].join(', ')})`,
      );
    }
  }
  return issues;
}

export function checkNpmPackagePolicy(
  manifest,
  packageJson,
  imports,
  { docsUsage = new Map(), sourceFiles = new Set() } = {},
) {
  const issues = [];
  const variants = mappings(manifest?.variants);
  checkDeclarationLocations(manifest, variants, issues);
  const packageImports = imports.filter(({ type }) => type === 'package');
  const components = [];
  for (const variant of variants) {
    const entries = getComponentEntries(variant);
    checkDeclarations(entries, packageJson, packageImports, docsUsage, issues);
    components.push(...entries.filter(({ directory }) => directory));
  }

  // Extra groups supply setup instructions instead of component dependencies.
  const reactFiles = new Set(
    variants
      .flatMap((variant) => mappings(variant.extras?.items))
      .filter((item) => item.group === 'react')
      .flatMap((item) => mappings(item.files))
      .flatMap(({ path }) =>
        typeof path === 'string' ? [normalize(path)] : [],
      ),
  );
  const runtimeImporters = new Map();
  for (const { file, kind, type, name, specifier } of imports) {
    if (type === 'local') continue;
    if (storybookImports.get(file)?.includes(specifier)) continue;
    if (type === 'nonliteral') {
      issues.push(
        `${file}: use a literal module path so npm imports can be checked`,
      );
      continue;
    }
    if (type === 'forbidden-path') {
      issues.push(
        `${file}: import a package by name instead of using a node_modules path (${specifier})`,
      );
      continue;
    }
    if (type === 'builtin') {
      if (!['test', 'tokens'].includes(kind)) {
        issues.push(`${file}: Node built-in ${specifier} is unavailable here`);
      }
      continue;
    }

    if (file === tokenScript && name === 'style-dictionary') continue;
    if (reactPackages.has(name)) {
      if (!reactFiles.has(file))
        issues.push(`${file}: only React extras can import ${name}`);
      continue;
    }
    const storySupport =
      ['story', 'docs', 'test'].includes(kind) &&
      ['src/components', 'src/base', 'src/layout'].some((root) =>
        isInside(file, root),
      );
    if (
      name === '@emulsify/core' &&
      (storySupport || isInside(file, 'src/util'))
    ) {
      continue;
    }

    const owners = components.filter(({ directory }) =>
      isInside(file, directory),
    );
    if (!owners.length || !isInside(file, 'src/components')) {
      issues.push(
        `${file}: npm package ${specifier} is allowed only in an installable component`,
      );
      continue;
    }
    for (const { entry, packages } of owners) {
      if (!Object.hasOwn(packages, name)) {
        issues.push(
          `${file}: declare ${name} in npmDependencies for ${entry.name}`,
        );
      }
    }
    if (kind === 'runtime') {
      // Nested install entries share the source file, so count its closest owner.
      const directory = closestComponentDirectory(owners);
      if (!runtimeImporters.has(name)) runtimeImporters.set(name, new Set());
      runtimeImporters.get(name).add(directory);
    }
  }

  for (const [name, directories] of runtimeImporters) {
    if (directories.size > 1) {
      issues.push(
        `${name}: runtime imports must stay in one component directory because Emulsify Core can emit shared ES modules (${[...directories].join(', ')})`,
      );
    }
  }
  return [
    ...issues,
    ...checkRuntimeUtilImports(components, imports, sourceFiles, reactFiles),
  ];
}
