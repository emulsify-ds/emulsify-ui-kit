/**
 * @file Associates built token references with the component styles that read them.
 */

import { readdir, readFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const cssVariables = /\bvar\(\s*(--[\w-]+)/gu;
const sassFunctions = {
  space: 'space',
  'font-family': 'ff',
  'font-size': 'fs',
  'font-weight': 'fw',
  'line-height': 'lh',
  'letter-spacing': 'ls',
};
const functionCalls = new RegExp(
  String.raw`(?<![\w-])(${Object.keys(sassFunctions).join('|')}|breakpoint)\(\s*(['"]?)([\w-]+)\2\s*(?=[,)])`,
  'gu',
);
const includeCalls =
  /@include\s+(?:[\w-]+\.)?(?:typography\(\s*(['"]?)(\$?[\w-]+)\1\s*(?=[,)])|([\w-]+)(?=\s*[(;]))/gu;
const eachList = /@each\s+([\w$,\s-]+?)\s+in\s*\(([^{}]+?)\)\s*\{/gu;
const focusTokens = [
  '--clr-focus',
  '--bw-focus',
  '--focus-offset',
  '--focus-style',
];
const sectionTokens = ['--space-section', '--space-32', 'breakpoint.md'];
const hookDescriptions = {
  '--comments-scroll-margin-block-start':
    'Leaves room above a linked comment for a sticky header.',
  '--rating-inline-size-star': 'Sets the width of one star in a score.',
  '--rating-color-star': 'Fills the earned portion of a score.',
  '--rating-color-star-empty': 'Outlines the unfilled stars in a score.',
  '--form-input-inline-size-star': 'Sets the width of a star in a radio group.',
  '--form-input-color-star': 'Fills stars up to the selected rating.',
  '--form-input-color-star-empty': 'Outlines the remaining rating choices.',
  '--offcanvas-border-radius':
    'Applies only to centered modals. Edge panes stay square.',
  '--status-border-radius':
    'Rounds only the two corners opposite the message accent.',
  '--error-summary-border-radius':
    'Rounds only the two corners opposite the error accent.',
  '--link-group-border-radius':
    'Rounds only the two corners opposite the box accent.',
};
const sharedMixins = new Map([
  ...['focus', 'focus-styles', 'form-control'].map((name) => [
    name,
    focusTokens,
  ]),
  ...[
    'section-padding',
    'section-padding-top',
    'section-padding-bottom',
    'margin-gap-top',
    'margin-gap-bottom',
  ].map((name) => [name, sectionTokens]),
]);

function typeStyles(name, scss) {
  if (!name.startsWith('$')) return [name];
  // Heading and Container enumerate their type styles in inline Sass lists.
  return [...scss.matchAll(eachList)].flatMap(([, bindings, values]) => {
    if (bindings.split(',').at(-1).trim() !== name) return [];
    return [
      ...values.matchAll(/(?:^|[:,])\s*(['"]?)([\w-]+)\1\s*(?=,|$)/gu),
    ].map(([, , style]) => style);
  });
}

function styleReferences(source, typography, mixins, seen = new Set()) {
  const scss = source.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/[^\r\n]*/gmu, '');
  const names = new Set(
    [...scss.matchAll(cssVariables)].map(([, name]) => name),
  );
  // Air selects the outer shadow inside the library. Trace the call site
  // so individual components only list the roles they actually request.
  for (const [, mixin, first, options] of scss.matchAll(
    /@include\s+glass\.(glass|glass-hover|elevation)\(\s*([\w$-]+)([^;]*);/gu,
  )) {
    if (/\$shadow:\s*none\b/u.test(options)) continue;
    const role = /\$elevation:\s*([\w-]+)/u.exec(options)?.[1];
    if (mixin === 'elevation' || role) {
      names.add('--el-' + (role ?? first));
    } else if (mixin === 'glass-hover') {
      // Hover lifts regular and control surfaces, including local wrappers.
      if (
        ['regular', 'control'].includes(first) ||
        (first.startsWith('$') &&
          /@include\s+-[\w-]+\(\s*(control|regular)\b/u.test(scss))
      ) {
        names.add('--el-lifted');
      }
    } else if (first.startsWith('$')) {
      // Local wrappers pass the surface through as their first argument.
      for (const [, surface] of scss.matchAll(
        /@include\s+-[\w-]+\(\s*(clear|media|control|photo|regular|primary|inverse)\b/gu,
      )) {
        names.add(
          ['clear', 'media'].includes(surface) ? '--el-flat' : '--el-raised',
        );
      }
    } else {
      names.add(
        ['clear', 'media'].includes(first) ? '--el-flat' : '--el-raised',
      );
    }
  }
  // Skin libraries delegate to Base. Count the release, hover pair and
  // optional label movement at the call site, not for every skin module.
  for (const [, options] of scss.matchAll(
    /@include\s+(?:interaction\.press|press-feedback)\b([^;]*);/gu,
  )) {
    names.add('--mo-duration');
    names.add('--mo-duration-feedback');
    names.add('--mo-duration-spatial');
    names.add('--mo-easing');
    if (/\$properties:\s*(?!\s*null\b)/u.test(options)) {
      names.add('--mo-easing-enter');
      names.add('--mo-easing-exit');
    }
    if (/\$label:/u.test(options)) names.add('--mo-easing-settle');
    if (/^\(\s*floating\b/u.test(options)) names.add('--el-lifted');
  }
  // Trace literal motion arguments, excluding mixin signatures and Sass
  // forwarding variables. The helpers assemble these CSS names dynamically.
  for (const [, categories] of scss.matchAll(
    /(?:\$category:\s*|motion-duration\(\s*)(\([\w,\s-]+\)|[\w-]+)(?=[^;{]*;)/gu,
  )) {
    for (const category of categories.match(/[\w-]+/gu) ?? []) {
      names.add('--mo-duration-' + category);
      names.add('--mo-duration');
    }
  }
  if (/\$settle:\s*true\b/u.test(scss)) {
    names.add('--mo-easing-settle');
    names.add('--mo-easing');
  }
  for (const [, step] of scss.matchAll(
    /@include\s+slide-in(?:-start)?\(\s*[^,;]+,\s*(4|8|16)\b/gu,
  )) {
    names.add('--mo-distance-' + { 4: 'sm', 8: 'md', 16: 'lg' }[step]);
    names.add('--space-' + step);
  }
  // Base aliases these properties outside the mixin bodies we inspect.
  for (const [, key] of scss.matchAll(
    /\$motion-(duration|easing(?:-enter|-exit)?)(?![\w-])/gu,
  )) {
    names.add(`--mo-${key}`);
  }
  for (const [, fn, , key] of scss.matchAll(functionCalls)) {
    if (fn === 'breakpoint') {
      names.add(`breakpoint.${key}`);
    } else {
      names.add(`--${sassFunctions[fn]}-${key}`);
      // A size-only heading reads the same two bounds as its full type style.
      if (fn === 'font-size' && /^h[1-4]$/u.test(key)) {
        names.add(`--fs-${key}-min`);
      }
    }
  }
  for (const [, , style, mixin] of scss.matchAll(includeCalls)) {
    for (const name of sharedMixins.get(mixin) ?? []) names.add(name);
    const called = mixins.get(mixin);
    if (called && !seen.has(mixin)) {
      seen.add(mixin);
      for (const name of styleReferences(called, typography, mixins, seen)) {
        names.add(name);
      }
    }

    const styles =
      mixin === 'formatted-text'
        ? ['h1', 'h2', 'h3', 'h4', 'h5']
        : typeStyles(style ?? mixin, scss);
    for (const styleName of styles) {
      const declarations = Object.values(typography[styleName] ?? {});
      if (declarations.length) names.add(`typography.${styleName}`);
      for (const [, name] of declarations.join(' ').matchAll(cssVariables)) {
        names.add(name);
      }
    }
  }
  return names;
}

export async function readComponentIndex(project) {
  const path = new URL('src/components/components.json', project);
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return {};
  }
}

export function publicTokenHooks(index, entries) {
  const existing = new Set(entries.map(({ name }) => name));
  const hooks = new Map();
  for (const { name: component, styling } of [
    ...(index.components ?? []),
    ...(index.layouts ?? []),
  ]) {
    for (const [name, fallback] of Object.entries(
      styling?.customProperties ?? {},
    )) {
      if (existing.has(name) || name.startsWith('--local-')) continue;
      if (!hooks.has(name)) {
        hooks.set(name, { components: new Set(), fallbacks: new Set() });
      }
      const hook = hooks.get(name);
      hook.components.add(component);
      for (const value of [fallback].flat()) {
        if (value !== null && value !== undefined && value !== '') {
          hook.fallbacks.add(value);
        }
      }
    }
  }

  return [...hooks.keys()].sort().map((name) => {
    const hook = hooks.get(name);
    const fallbacks = [...hook.fallbacks];
    return {
      name,
      tier: 'hook',
      description:
        hookDescriptions[name] ??
        `Adjusts the ${name.slice(2).replaceAll('-', ' ')}.`,
      value: fallbacks.length > 1 ? fallbacks : fallbacks[0],
      components: [...hook.components].sort(),
    };
  });
}

async function filesIn(root) {
  try {
    return await readdir(root, { recursive: true });
  } catch (error) {
    // An installed theme may have only Base and Layout.
    if (error.code !== 'ENOENT') throw error;
    return [];
  }
}

function componentFor(file, ids) {
  for (let folder = dirname(file); ; folder = dirname(folder)) {
    if (ids.has(folder)) return ids.get(folder);
    if (folder === '.') return undefined;
  }
}

export async function addTokenReaders(
  project,
  entries,
  { typography = {}, paletteRoles = {} } = {},
) {
  const readers = new Map(
    entries.map(({ name, components }) => [name, new Set(components)]),
  );
  const base = fileURLToPath(new URL('src/base/', project));
  const skins = fileURLToPath(new URL('src/skins/', project));
  const packages = (await filesIn(skins))
    .filter((file) => basename(file) === 'skin.json')
    .map(dirname)
    .filter((path) => path !== '.' && path === basename(path));
  const mixins = new Map();
  for (const file of await filesIn(base)) {
    if (!file.endsWith('.scss') || !basename(file).startsWith('_')) continue;
    const scss = await readFile(join(base, file), 'utf8');
    for (const [, name, code] of scss.matchAll(
      /^@mixin\s+([\w-]+)\b([^{]*\{[\s\S]*?)^\}/gmu,
    )) {
      mixins.set(name, code);
    }
  }

  for (const group of ['components', 'layout']) {
    const root = fileURLToPath(new URL(`src/${group}/`, project));
    const files = await filesIn(root);
    const schemaSuffix = group === 'components' ? '.component.yml' : '.yml';
    const ids = new Map(
      files
        .filter((file) => file.endsWith(schemaSuffix))
        .map((file) => [dirname(file), basename(file, schemaSuffix)]),
    );
    const skinRoots = packages.map((name) => join(skins, name, group));
    for (const directory of [root, ...skinRoots]) {
      for (const file of directory === root
        ? files
        : await filesIn(directory)) {
        if (!file.endsWith('.scss') || basename(file).startsWith('sb-'))
          continue;
        const id = componentFor(file, ids);
        if (!id) continue;
        const source = await readFile(join(directory, file), 'utf8');
        for (const name of styleReferences(source, typography, mixins)) {
          readers.get(name)?.add(id);
        }
      }
    }
  }

  for (const [palette, roles] of Object.entries(paletteRoles)) {
    const components = readers.get(palette);
    if (!components) continue;
    for (const role of roles) {
      for (const reader of readers.get(role) ?? []) components.add(reader);
    }
  }

  return entries.map((entry) => ({
    ...entry,
    components: [...readers.get(entry.name)].sort(),
  }));
}
