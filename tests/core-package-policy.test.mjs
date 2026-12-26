/**
 * @file Check the kit's own tooling against the installed Core package.
 */

import assert from 'node:assert/strict';
import { existsSync, globSync, readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, relative } from 'node:path';
import test from 'node:test';
import semver from 'semver';
import {
  parseJavaScript,
  scanJavaScriptImports,
  scanSassImports,
  stylesheetPattern,
} from './npm-package-imports.mjs';

const root = join(import.meta.dirname, '..');
const requireKit = createRequire(join(root, 'package.json'));
const requireCore = createRequire(
  requireKit.resolve('@emulsify/core/package.json'),
);
const kit = requireKit('./package.json');
const core = requireCore('./package.json');
const declared = { ...kit.dependencies, ...kit.devDependencies };

// Some packages export subpaths only, or hide their package.json.
function manifest(from, name) {
  const path = from.resolve
    .paths(name)
    .map((dir) => join(dir, name, 'package.json'))
    .find(existsSync);
  assert.ok(
    path,
    'Cannot resolve ' + name + ' from ' + from.resolve.paths(name)[0],
  );
  return realpathSync(path);
}

const packagePath = /\bnode_modules\/((?:@[\w.-]+\/)?[\w.-]+)/g;

function* sourcePackages() {
  const files = globSync(
    [
      '*.{js,cjs,mjs}',
      '{src,tests,config,scripts}/**/*.{js,mjs,cjs,jsx,ts,tsx,scss,sass,css,mdx}',
    ],
    { cwd: root, exclude: ['tests/fixtures/npm-packages/**'] },
  );
  for (const file of files) {
    let source = readFileSync(join(root, file), 'utf8');
    if (file.endsWith('.mdx')) {
      source = source.match(/^import\s[\s\S]*?;$/gm)?.join('\n') ?? '';
    }
    const imports = stylesheetPattern.test(file)
      ? scanSassImports(source, file, { root })
      : scanJavaScriptImports(parseJavaScript(source, file), file);
    for (const entry of imports) {
      if (entry.type === 'forbidden-path') {
        yield [...entry.specifier.matchAll(packagePath)].at(-1)[1];
      }
      if (entry.type !== 'package' || entry.name === 'virtual:emulsify-skins')
        continue;
      // Sass True registers its own 'true' import for the Sass suites.
      yield entry.name === 'true' && file.endsWith('.test.scss')
        ? 'sass-true'
        : entry.name;
    }
  }
}

// Follow the executable to its npm package (e.g. commitlint).
function* scriptPackages() {
  const shell = new Set(['node', 'npm', 'sh', 'rm', 'mkdir', 'printf', 'exit']);
  for (const script of [
    ...Object.values(kit.scripts),
    ...Object.values(kit['lint-staged']).flat(),
  ]) {
    for (const [, name] of script.matchAll(packagePath)) yield name;
    for (const part of script.split(/&&|\|\|?|;/)) {
      const command = part
        .trim()
        .replace(/^(?:npx|npm exec)\s+/, '')
        .split(/\s+/)
        .find((word) => !word.includes('=') && !word.startsWith('-'));
      if (!command || shell.has(command) || command.startsWith('node_modules/'))
        continue;
      const executable = realpathSync(join(root, 'node_modules/.bin', command));
      const name = [...relative(root, executable).matchAll(packagePath)].at(
        -1,
      )?.[1];
      assert.ok(name, 'Unknown npm command ' + command);
      yield name;
    }
  }
}

// The split-styles test reads the SCSS plugin's property data. Prettier
// is a required peer of Core's lint plugin. Check each link back to Core.
const providers = {
  'known-css-properties': [
    'stylelint-config-standard-scss',
    'stylelint-config-recommended-scss',
    'stylelint-scss',
  ],
  prettier: ['eslint-plugin-prettier'],
};

function providerFor(name) {
  let from = requireCore;
  for (const provider of providers[name] ?? []) {
    assert.ok(
      from('./package.json').dependencies[provider],
      provider + ' must come from Core',
    );
    from = createRequire(manifest(from, provider));
  }
  if (from !== requireCore) {
    assert.equal(
      manifest(requireKit, name),
      manifest(from, name),
      name + ' differs from its provider',
    );
  }
  return from('./package.json');
}

test('starter installs can fetch the locked Core commit over HTTPS', () => {
  const source = declared['@emulsify/core'];
  if (!source.startsWith('git+')) return;

  // npm can rewrite HTTPS to SSH on reinstall. Starters have no SSH key.
  const { packages } = requireKit('./package-lock.json');
  const resolved = packages['node_modules/@emulsify/core']?.resolved;
  assert.match(
    resolved,
    /^git\+https:\/\/github\.com\/emulsify-ds\/emulsify-core\.git#[a-f0-9]{40}$/,
  );
  if (/#[a-f0-9]{40}$/.test(source)) assert.equal(resolved, source);
});

test('the kit and Core resolve the same copy of every borrowed package', () => {
  // Include Core's tools even when invoked indirectly, so an override
  // cannot silently downgrade a dependency such as glob.
  const packages = new Set([
    ...Object.keys(core.dependencies),
    ...sourcePackages(),
    ...scriptPackages(),
  ]);
  for (const name of packages) {
    if (Object.hasOwn(declared, name) && name !== 'storybook') continue;
    const path = manifest(requireKit, name);
    assert.equal(
      path,
      manifest(requireCore, name),
      name + ' has a second copy under Core',
    );
    const owner = providerFor(name);
    const range = owner.dependencies?.[name] ?? owner.peerDependencies?.[name];
    assert.ok(range, name + ' is undeclared and Core does not provide it');
    assert.ok(
      semver.satisfies(requireKit(path).version, range),
      name + ' must satisfy ' + range,
    );
  }
});

test('the kit leaves compatible tools to Core except for its Docs pair', () => {
  const exceptions = {
    storybook: 'Pin the Docs peer so npm cannot install a second Storybook.',
    '@storybook/addon-docs': 'Projects opt into Docs at the exact Core patch.',
  };
  for (const [name, reason] of Object.entries(exceptions)) {
    assert.equal(
      kit.devDependencies[name],
      core.dependencies.storybook,
      reason,
    );
  }
  assert.ok(!declared['@jest/globals'], 'Use the globals injected by Jest.');
  assert.ok(
    !declared['stylelint-order'],
    'Use the plugin supplied by the clean-order preset.',
  );
  for (const [name, range] of Object.entries(declared)) {
    const provided = core.dependencies[name];
    if (!provided || Object.hasOwn(exceptions, name)) continue;
    assert.ok(
      !semver.intersects(provided, range),
      name + ' is already provided by Core at ' + provided,
    );
  }
});
