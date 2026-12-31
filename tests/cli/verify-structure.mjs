/**
 * @file Check the CSS a Drupal starter (or the kit) actually built. Run from its
 * root. A valid Sass entry can still be omitted or bundled into another file.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, globSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, join, relative, resolve } from 'node:path';
import { checkStructureOutput } from '../structure-output.mjs';
import index from '../../src/components/components.json' with { type: 'json' };

// CI installs dependencies in the starter, not in the checkout with this test.
const project = createRequire(resolve('package.json'));
const { parse } = createRequire(project.resolve('@emulsify/core/package.json'))(
  'postcss-scss',
);
const unlayered = process.argv.includes('--unlayered');
const partial = process.argv.includes('--partial');
// Without layers a matching skin selector can still be present. Look for
// layout or wrapping, including small entries such as Heading and Placeholder.
const layoutProperty =
  /^(?:display|position|align-items|overflow(?:-x|-y|-wrap)?)$/u;

function structure(file, layer = 'components') {
  const sheet = parse(readFileSync(file, 'utf8'), { from: file });
  const declarations = [];
  sheet.walkDecls((decl) => {
    if (decl.parent.type !== 'rule') return;
    // Skins may position decorative pseudo-elements, even with no Structure.
    if (/:(?:before|after)\b/u.test(decl.parent.selector)) return;
    let parent = decl.parent.parent;
    while (parent && parent.name !== 'layer') parent = parent.parent;
    if (
      unlayered ? !parent : parent?.params === `emulsify.${layer}.structure`
    ) {
      declarations.push(decl);
    }
  });
  return (selector, property, value) => {
    const found = declarations.some(
      (decl) =>
        selector.test(decl.parent.selector) &&
        (property ? decl.prop === property : layoutProperty.test(decl.prop)) &&
        (!value || value.test(decl.value)) &&
        (property !== 'outline' || decl.important),
    );
    assert.ok(
      found,
      `${file} lacks Structure for ${selector} (${property ?? 'layout'})`,
    );
  };
}

function blockSelector(block) {
  return new RegExp(`\\.${block}(?:__|--|[^\\w-]|$)`, 'u');
}

// Probe behavior as well as ownership where skin and structure share selectors.
const checks = {
  disclosure: [/\.disclosure__summary\b/u, 'display', /^flex$/u],
  base: [/\.base-menu__list\[hidden\]/u, 'display', /^none$/u],
  main: [/\.main-nav__menu-list\b/u, 'align-items', /^center$/u],
  forms: [
    /\.form-type-checkbox\b/u,
    'gap',
    /^var\(--space-8,\s*(?:0?\.5rem|8px)\)$/u,
  ],
  hero: [/^\.hero$/u, 'display', /^grid$/u],
};
let count = 0;
for (const { path, name, styling } of index.components) {
  // Use the kit's entries so missing starter files cannot silently opt out.
  // Media Box composes other components and has no stylesheet of its own.
  const entry = new URL(`../../${path}/${name}.scss`, import.meta.url);
  if (!existsSync(entry)) continue;
  if (partial && !existsSync(path)) continue;
  const check = structure(
    join('components', relative('src/components', path), name + '.css'),
  );
  check(...(checks[name] ?? [blockSelector(styling.block)]));
  count += 1;
}
assert.ok(count, 'No installed component entries found');

const layout = structure('dist/layout/layout.css');
for (const { styling } of index.layouts) {
  layout(blockSelector(styling.block));
}
structure('dist/base/base.css', 'base')(
  /^:focus-visible$/u,
  'outline',
  /max\(2px,\s*var\(--bw-focus/u,
);
console.log(
  `Verified Structure in ${count} component stylesheets, Base and layout.`,
);

// Drupal must never deploy a guide, even if Core compiles or flattens its files.
const guides = globSync('src/storybook/guides/**/*', { withFileTypes: true })
  .filter((file) => file.isFile())
  .map(({ name }) => name);
if (guides.length) {
  const names = new Set(
    guides.flatMap((name) => [name, name.replace(/\.scss$/u, '.css')]),
  );
  const runtime = globSync(['components/**/*', 'dist/**/*'], {
    exclude: ['dist/storybook/**'],
  });
  assert.deepEqual(
    runtime.filter((file) => {
      if (!names.has(basename(file, '.map'))) return false;
      // The Forms component and its example are both called forms.twig.
      const source = join('src', file);
      return (
        !existsSync(source) || !readFileSync(file).equals(readFileSync(source))
      );
    }),
    [],
    'Guide files outside dist/storybook/',
  );
  console.log(`Verified ${guides.length} guide files stay out of Drupal.`);
}

if (
  process.env.STARTER_SKIN === 'none' &&
  process.env.STARTER_COLORWAYS === 'none'
) {
  const files = new Map();
  for (const path of globSync(['components/**/*', 'dist/**/*'], {
    withFileTypes: true,
  })) {
    if (!path.isFile()) continue;
    const file = relative('.', join(path.parentPath, path.name)).replaceAll(
      '\\',
      '/',
    );
    const key = file.replace(/^dist\//u, '');
    files.set(
      key,
      /\.(?:css|js|gitkeep)$/u.test(file) ? readFileSync(file, 'utf8') : '',
    );
  }
  checkStructureOutput(files, true);
  // Core only replaces generated files that still match its ownership record.
  const owned = JSON.parse(
    readFileSync('components/.emulsify-sdc-copies.json', 'utf8'),
  ).files;
  for (const name of ['teaser', 'stats-group']) {
    if (partial && !existsSync(join('src/components', name))) continue;
    const file = name + '/' + name + '.component.yml';
    const bytes = readFileSync(join('components', file));
    assert.ok(
      owned[file]?.includes(createHash('sha256').update(bytes).digest('hex')),
      'A skin switch must be able to restore ' + file,
    );
  }
  console.log('Verified System-only size, paint and script budgets.');
}
