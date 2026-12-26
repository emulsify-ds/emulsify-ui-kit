/**
 * @file Enforces the Sass file, hook, and layer contracts for kit styles.
 */

import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, posix, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { createSkinImporter, listSkins } from '@emulsify/core/skins';
import scss from 'postcss-scss';
import parseValue from 'postcss-value-parser';
import { compile } from 'sass';
import index from '../src/components/components.json' with { type: 'json' };
import exceptions from './fixtures/style-hook-exceptions.json' with { type: 'json' };

const require = createRequire(import.meta.resolve('stylelint'));
// eslint-disable-next-line import/no-extraneous-dependencies -- Reuse Stylelint's own CSS property database.
const { all: cssProperties } = require('known-css-properties');
const propertyNames = new Set(cssProperties);
const root = resolve(import.meta.dirname, '..');
const read = (path) => readFileSync(resolve(root, path), 'utf8');
const layers = ['structure', 'skin'];
const entries = [...index.components, ...index.layouts];
const layoutEntry = 'src/layout/layout.scss';
const platformLayer = 'emulsify.platform';
const kitLayers = new Set([
  'emulsify.tokens',
  'emulsify.colorways',
  'emulsify.base.structure',
  'emulsify.base.skin',
  'emulsify.components.structure',
  'emulsify.components.skin',
  'emulsify.utilities',
]);
const stylesheetSources = globSync('src/**/*.{scss,css}', { cwd: root })
  .map((path) => path.replaceAll('\\', '/'))
  // Opt-in settings are intentionally unlayered. The settings tests check
  // their allowed selectors and declarations separately.
  .filter(
    (path) => !/^src\/storybook\/settings\/(?:serif|rounded)\.css$/u.test(path),
  )
  .sort();
const isStorybookStyle = (path) => basename(path).startsWith('sb-');
const isSkinStyle = (path) => path.includes('/skins/');
const sourceStyles = stylesheetSources.filter((path) => !isSkinStyle(path));
const skinStyles = stylesheetSources.filter(isSkinStyle);
const kitSkins = listSkins(root).map(({ name }) => name);
const modulePath = (slot, skin) =>
  posix.join(posix.dirname(slot), 'skins', skin, basename(slot));
const partials = new Map(
  sourceStyles.flatMap((path) => {
    const match = /^_(.+)-(structure|skin)\.scss$/u.exec(basename(path));
    if (!match) return [];
    const [, name, layer] = match;
    return [[path, { stem: `${posix.dirname(path)}/${name}`, layer }]];
  }),
);
const slots = new Set(
  [...partials]
    .filter(([, { layer }]) => layer === 'skin')
    .map(([path]) => path),
);

function isHookName(name, hook) {
  const prefix = `--${name}-`;
  if (!hook.startsWith(prefix)) return false;

  const parts = hook.slice(prefix.length).split('-');
  if (!parts.every((part) => /^[a-z][a-z0-9]*$/u.test(part))) return false;
  return parts.some((_, index) =>
    propertyNames.has(parts.slice(0, index + 1).join('-')),
  );
}

function isSassSetup(node) {
  return (
    node.type === 'comment' ||
    (node.type === 'decl' && node.prop.startsWith('$')) ||
    (node.type === 'atrule' &&
      ['use', 'forward', 'mixin', 'function'].includes(node.name))
  );
}

function checkPartial(path, layer, style, childHooks, errors) {
  const sheet = scss.parse(read(path), { from: path });
  for (const node of sheet.nodes) {
    if (isSassSetup(node)) continue;
    if (
      node.type === 'atrule' &&
      node.name === 'include' &&
      node.params === layer &&
      node.nodes
    )
      continue;
    errors.push(`${path} emits styles outside @include ${layer}`);
  }

  sheet.walkDecls((declaration) => {
    const { prop, parent } = declaration;
    if (!Object.hasOwn(style.customProperties, prop) || childHooks.has(prop)) {
      return;
    }
    if (
      path.endsWith('/_container-structure.scss') &&
      /^--content-width(?:-(?:full|wide|narrow))?$/u.test(prop) &&
      parent.type === 'rule' &&
      parent.selector === ':root'
    ) {
      return;
    }
    errors.push(
      `${path} must read ${prop} with a fallback instead of declaring it`,
    );
  });
}

function hookExceptions({ name, styling }) {
  const childHooks = new Set();
  for (const [hook, owner] of Object.entries(
    exceptions.childHooks[name] ?? {},
  )) {
    const child = index.components.find((item) => item.name === owner);
    assert.ok(
      owner !== name &&
        hook.startsWith(`--${owner}-`) &&
        Object.hasOwn(child?.styling.customProperties ?? {}, hook),
      `${name} must use a hook owned by the referenced component: ${hook}`,
    );
    childHooks.add(hook);
  }

  const sharedHooks = new Set();
  for (const [hook, owner] of Object.entries(
    exceptions.sharedHooks[name] ?? {},
  )) {
    const other = index.components.find((item) => item.name === owner);
    assert.ok(
      owner !== name &&
        hook.startsWith(`--${owner}-`) &&
        Object.hasOwn(other?.styling.customProperties ?? {}, hook) &&
        Object.hasOwn(styling.customProperties, hook) &&
        other.styling.customPropertyLayers?.[hook] ===
          styling.customPropertyLayers?.[hook],
      `${name} must use the same layer as the owner of its shared hook: ${hook}`,
    );
    sharedHooks.add(hook);
  }
  return { childHooks, sharedHooks };
}

const sourceOwners = new Map(entries.map(({ path }) => [path, []]));
const unknownStyles = [];
for (const path of sourceStyles) {
  if (
    isStorybookStyle(path) ||
    !/^src\/(?:components|layout)\//u.test(path) ||
    path === layoutEntry
  ) {
    continue;
  }
  let directory = posix.dirname(path);
  while (directory !== 'src' && !sourceOwners.has(directory)) {
    directory = posix.dirname(directory);
  }
  if (sourceOwners.has(directory)) sourceOwners.get(directory).push(path);
  else unknownStyles.push(path);
}

function checkEntry(path, imports) {
  const rules = scss
    .parse(read(path), { from: path })
    .nodes.filter(({ type }) => type !== 'comment');
  assert.ok(
    rules.every(({ type, name }) => type === 'atrule' && name === 'use'),
    `${path} may only load the paired partials with @use`,
  );
  assert.deepEqual(
    rules.map(({ params }) => params),
    imports,
    `${path} must load the structure partials before the skin partials`,
  );
}

function partialImports(parts, entryPath) {
  return layers.flatMap((layer) =>
    [...parts].sort().map((stem) => {
      const path = posix.relative(posix.dirname(entryPath), stem);
      return `'${path}-${layer}'`;
    }),
  );
}

test('every component and layout stylesheet has an indexed owner', () => {
  assert.deepEqual(unknownStyles, []);
});

for (const entry of entries) {
  const { name, path, styling } = entry;
  const files = sourceOwners.get(path);
  const isLayout = entry.group === 'Layout';
  const entryPath = `${path}/${name}.scss`;
  if (!files.length) continue;
  test(`${name} follows the structure and skin contract`, () => {
    const { childHooks, sharedHooks } = hookExceptions(entry);
    const errors = [];
    const parts = new Set();

    for (const file of files) {
      if (file === entryPath && !isLayout) continue;
      const partial = partials.get(file);
      if (partial) {
        const { stem, layer } = partial;
        parts.add(stem);
        if (layer === 'structure') {
          checkPartial(file, layer, styling, childHooks, errors);
        } else {
          for (const skin of kitSkins) {
            checkPartial(
              modulePath(file, skin),
              layer,
              styling,
              childHooks,
              errors,
            );
          }
        }
      } else if (
        !basename(file).startsWith('_') ||
        !file.endsWith('.scss') ||
        !scss.parse(read(file), { from: file }).nodes.every(isSassSetup)
      ) {
        errors.push(`${file} emits CSS and needs a structure and skin pair`);
      }
    }
    assert.ok(parts.has(`${path}/${name}`), `Missing ${name} partials`);

    if (!isLayout) checkEntry(entryPath, partialImports(parts, entryPath));

    for (const hook of Object.keys(styling.customProperties)) {
      if (!layers.includes(styling.customPropertyLayers?.[hook])) {
        errors.push(
          `${hook} needs a structure or skin layer in the Styling API`,
        );
      }
      if (
        !isHookName(name, hook) &&
        !exceptions.legacyHooks[hook] &&
        !sharedHooks.has(hook) &&
        !childHooks.has(hook)
      ) {
        errors.push(`${hook} must use --${name}-<property>[-<state>]`);
      }
    }
    assert.deepEqual(errors, []);
  });
}

test('Layout loads each structure partial before the skins', () => {
  const parts = new Set(
    index.layouts.flatMap(({ path }) =>
      sourceOwners.get(path).flatMap((file) => {
        const stem = partials.get(file)?.stem;
        return stem ? [stem] : [];
      }),
    ),
  );
  checkEntry(layoutEntry, partialImports(parts, layoutEntry));
});

test('each source skin slot forwards only its own path', () => {
  const errors = [];
  for (const path of slots) {
    const url = path.slice('src/'.length).replace(/\/_([^/]+)\.scss$/u, '/$1');
    const [comment, forward, ...rest] = read(path).trimEnd().split(/\r?\n/u);
    if (
      !/^\/\/ .+active skin\b/iu.test(comment) ||
      forward !== `@forward 'emulsify-skin:${url}';` ||
      rest.length
    ) {
      errors.push(
        `${path} needs an active skin comment and must forward ${url}`,
      );
    }
  }
  assert.deepEqual(errors, []);
});

test('each kit skin supplies exactly one module beside every slot', () => {
  assert.ok(kitSkins.length, 'The kit must ship a skin package');
  const expected = [...slots].flatMap((slot) =>
    kitSkins.map((skin) => modulePath(slot, skin)),
  );
  assert.deepEqual(
    skinStyles.filter((path) => /-skin\.(?:scss|css)$/u.test(path)),
    expected.sort(),
  );
  assert.deepEqual(
    skinStyles.filter((path) =>
      /^src\/skins\/[^/]+\/(?:base|components|layout)\//u.test(path),
    ),
    [],
    'Kit packages must leave no styles in the legacy module directories',
  );
});

test('skin styles do not load slots', () => {
  const errors = [];
  for (const path of skinStyles) {
    scss.parse(read(path), { from: path }).walkAtRules((rule) => {
      if (/['"]emulsify-skin:/u.test(rule.params)) {
        errors.push(`${path} must use relative paths rather than skin URLs`);
      }
    });
  }
  assert.deepEqual(errors, []);
});

function hasTypeRole(node) {
  if (node?.type !== 'function') return false;
  const args = node.nodes.filter(
    ({ type }) => !['space', 'comment', 'div'].includes(type),
  );
  if (node.value === 'font-size') return true;
  if (node.value === 'var') {
    return args.length === 1
      ? args[0].value.startsWith('--fs-')
      : hasTypeRole(args[1]);
  }
  if (node.value === 'clamp') {
    return hasTypeRole(args[0]) && hasTypeRole(args[2]);
  }
  if (node.value === 'min' || node.value === 'max') {
    // A token can cap a fluid size or set a floor on the inherited size.
    const bounds = args.filter(
      (arg) =>
        !(node.value === 'max' && arg.value === '1em') &&
        !['cqi', 'vw'].includes(parseValue.unit(arg.value).unit),
    );
    return bounds.length > 0 && bounds.every(hasTypeRole);
  }
  return false;
}

function validFontSize(value) {
  if (/^(?:inherit|initial|revert|revert-layer|unset)$/u.test(value))
    return true;
  // Unwrap Sass interpolation before parsing CSS functions.
  const { nodes } = parseValue(value.replaceAll(/#\{([^{}]+)\}/gu, '$1'));
  return nodes.length === 1 && hasTypeRole(nodes[0]);
}

test('fluid font sizes need token bounds', () => {
  assert.ok(validFontSize("clamp(font-size('small'), 3.5cqi, var(--fs-lead))"));
  assert.ok(validFontSize("max(font-size('small'), 1em)"));
  assert.ok(!validFontSize('14px'));
  assert.ok(!validFontSize('max(1rem, 1em)'));
  assert.ok(!validFontSize("clamp(font-size('small'), 3.5cqi, 1.25rem)"));
  assert.ok(!validFontSize('min(var(--fs-hero), max(1rem, 15cqi))'));
});

test('skin font sizes use type roles', () => {
  const errors = [];
  for (const path of skinStyles) {
    const sheet = scss.parse(read(path), { from: path });
    sheet.walkDecls(/^font-size$/iu, ({ value, source }) => {
      if (!validFontSize(value)) {
        errors.push(
          `${path}:${source.start.line} use a type role for ${value}`,
        );
      }
    });
  }
  assert.deepEqual(errors, []);
});

function containingLayer(node) {
  const names = [];
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (parent.type === 'atrule' && parent.name.toLowerCase() === 'layer') {
      names.unshift(parent.params);
    }
  }
  return names.join('.');
}

function cssLayerViolations(css, storybookStyle = false) {
  const violations = [];
  scss.parse(css).walk((node) => {
    let layer;
    if (node.type === 'atrule' && node.name.toLowerCase() === 'import') {
      const [, qualifier] = parseValue(node.params).nodes.filter(
        ({ type }) => type !== 'space' && type !== 'comment',
      );
      layer =
        qualifier?.type === 'function' &&
        qualifier.value.toLowerCase() === 'layer'
          ? parseValue.stringify(qualifier.nodes).trim()
          : '';
    } else if (
      node.type === 'rule' ||
      (node.type === 'decl' && node.parent.type !== 'rule')
    ) {
      layer = containingLayer(node);
    } else return;

    const reserved =
      layer === platformLayer || layer.startsWith(platformLayer + '.');
    if (!reserved && (storybookStyle || kitLayers.has(layer))) return;
    const target =
      node.selector ?? (node.prop || `@${node.name} ${node.params}`);
    const failure = reserved
      ? 'is in the reserved emulsify.platform layer'
      : `is outside the kit’s Emulsify layers${layer ? ` (${layer})` : ''}`;
    violations.push(`line ${node.source.start.line}: ${target} ${failure}`);
  });
  return violations;
}

test('the compiled layer check rejects unlayered, unnamed, and reserved rules', () => {
  const cases = [
    ['@layer emulsify.platform, emulsify.tokens;', 0],
    [
      '@media all { @layer emulsify.components.structure { .grid { display: grid; } } }',
      0,
    ],
    [
      '@layer emulsify { @layer base.skin { .heading { color: CanvasText; } } }',
      0,
    ],
    ['@layer emulsify.base.skin { @font-face { font-family: Example; } }', 0],
    ['@import "example.css" layer(emulsify.components.structure);', 0],
    ['@import "example.css";', 1],
    ['@import url("example.css") layer(emulsify.platform);', 1],
    ['@layer { .grid { display: grid; } }', 1],
    ['@layer another-system { .grid { display: grid; } }', 1],
    ['@layer emulsify.platform { .grid { display: grid; } }', 1],
    ['@media all { .grid { display: grid; } }', 1],
    ['@font-face { font-family: Example; }', 1],
  ];
  for (const [css, expected] of cases) {
    assert.equal(cssLayerViolations(css).length, expected, css);
  }
  assert.deepEqual(
    cssLayerViolations('.example { display: block; }', true),
    [],
  );
  assert.match(
    cssLayerViolations('@layer emulsify.platform { .example {} }', true)[0],
    /reserved emulsify\.platform layer/u,
  );
});

for (const skin of [...kitSkins, 'none']) {
  test(`compiled kit styles emit rules only in Emulsify layers with ${skin} selected`, () => {
    const options = {
      loadPaths: [resolve(root, 'src'), resolve(root, 'node_modules')],
      importers: [
        createSkinImporter({ projectDir: root, skin }),
        {
          findFileUrl(specifier) {
            try {
              return new URL(import.meta.resolve(specifier));
            } catch (error) {
              if (
                ![
                  'ERR_MODULE_NOT_FOUND',
                  'ERR_PACKAGE_PATH_NOT_EXPORTED',
                ].includes(error.code)
              )
                throw error;
              return null;
            }
          },
        },
      ],
    };
    const loaded = new Set();
    const errors = sourceStyles
      .filter(
        (path) => !path.endsWith('.scss') || !basename(path).startsWith('_'),
      )
      .flatMap((path) => {
        const { css, loadedUrls } = path.endsWith('.scss')
          ? compile(resolve(root, path), options)
          : { css: read(path), loadedUrls: [] };
        for (const url of loadedUrls) loaded.add(url.href);
        return cssLayerViolations(css, isStorybookStyle(path)).map(
          (violation) => `${path} ${violation}`,
        );
      });
    assert.deepEqual(errors, []);
    for (const slot of slots) {
      for (const name of kitSkins) {
        const path = modulePath(slot, name);
        assert.equal(
          loaded.has(pathToFileURL(resolve(root, path)).href),
          skin === name,
          `${path} with ${skin} selected`,
        );
      }
    }
  });
}
