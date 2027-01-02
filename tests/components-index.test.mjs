/**
 * @file Checks the published component index and its installation dependencies.
 */

import assert from 'node:assert/strict';
import {
  globSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { test } from 'node:test';

import {
  componentIndexPath,
  componentMapPath,
  componentSummaryPath,
  generateComponentIndexes,
} from '../scripts/components-index.mjs';
import { getComponentEntries } from './npm-package-policy.mjs';

const root = resolve(import.meta.dirname, '..');
const read = (file) => readFileSync(resolve(root, file), 'utf8');
const generated = generateComponentIndexes(root);
const index = JSON.parse(read(componentIndexPath));
const { components, layouts } = index;
const summarySource = read(componentSummaryPath);
const summary = JSON.parse(summarySource);
const manifest = JSON.parse(read('system.emulsify.json'));

function missingDependencies(variant) {
  const entries = new Map(
    getComponentEntries(variant).map(({ directory, entry }) => [
      directory,
      entry,
    ]),
  );
  const directories = new Map(components.map(({ name, path }) => [name, path]));
  const issues = [];
  for (const { path, includes } of components) {
    const entry = entries.get(path);
    if (!entry) continue;
    for (const name of includes) {
      const target = entries.get(directories.get(name))?.name;
      if (!target || !entry.dependency?.includes(target)) {
        issues.push(
          `system.emulsify.json: ${entry.name} must depend on ${target ?? name}`,
        );
      }
    }
  }
  return issues;
}

test('the component index matches the source', () => {
  assert.ok(
    read(componentIndexPath) === generated[componentIndexPath],
    'Run npm run components:index to refresh the component index.',
  );
});

test('the skin author’s map covers the current component and layout sources', () => {
  const map = read(componentMapPath);
  assert.ok(
    map === generated[componentMapPath],
    'Run npm run components:index to refresh the component map.',
  );
  const sections = new Map(
    map
      .split(/^## /m)
      .slice(1)
      .map((section) => [section.split('\n')[0], section]),
  );
  const entries = [...components, ...layouts];
  assert.deepEqual(
    [...sections.keys()],
    entries.map(({ name }) => name),
  );
  for (const { name, path, internal, styling } of entries) {
    const section = sections.get(name);
    assert.ok(section.includes(`(../../${path})`), path);
    assert.match(
      section,
      internal ? /Stories that include this component/ : /Story IDs/,
      name,
    );
    for (const hook of [
      styling.block,
      ...styling.elements,
      ...styling.modifiers,
      ...styling.hooks,
    ])
      assert.ok(section.includes(`\`.${hook}\``), hook);
    for (const property of [
      ...Object.keys(styling.customProperties),
      ...Object.keys(styling.dataAttributes),
    ])
      assert.ok(section.includes(`\`${property}\``), property);
  }
  for (const file of globSync(
    'src/{components,layout}/**/_*-{skin,structure}.scss',
    { cwd: root },
  )) {
    const path = file.replaceAll('\\', '/');
    assert.ok(map.includes(`(../../${path})`), path);
  }
  assert.match(sections.get('base'), /components-navigation-main--main/);
  assert.match(sections.get('media-box'), /No Sass of its own/);
  assert.match(
    sections.get('form-input'),
    /components-forms-form-inputs--textarea/,
  );
  assert.doesNotMatch(sections.get('forms'), /components-forms-form-inputs--/);
});

test('the compact index matches the full index and the published usage guidance', () => {
  assert.ok(
    summarySource === generated[componentSummaryPath],
    'Run npm run components:index to refresh the component summary.',
  );
  assert.equal(summary.version, index.version);
  assert.equal(summary.componentIdFormat, index.componentIdFormat);
  for (const { note } of [index, summary]) {
    assert.match(note, /whole kit/i);
    assert.match(note, /emulsify component list --installed/);
  }
  const fields = [
    'name',
    'title',
    'description',
    'group',
    'status',
    'path',
    'includes',
    'docs',
  ];
  for (const collection of ['components', 'layouts']) {
    const entries = summary[collection].map(
      ({ whenToUse, whenNotToUse, ...entry }) => {
        assert.ok(
          whenToUse.length,
          `${entry.name}: Missing “When to use” guidance.`,
        );
        assert.ok(
          whenNotToUse.length,
          `${entry.name}: Missing “When not to use” guidance.`,
        );
        return entry;
      },
    );
    assert.deepEqual(
      entries,
      index[collection].map((entry) => ({
        ...Object.fromEntries(fields.map((field) => [field, entry[field]])),
        ...(entry.react && { react: entry.react }),
      })),
    );
  }
});

test('the published component summary fits its size budget', () => {
  const bytes = Buffer.byteLength(summarySource);
  assert.ok(
    bytes < 44_000,
    `Component summary is ${bytes} bytes. Keep it under 44 KB.`,
  );
});

test('the index extracts a fixture component’s styling API from its source', (t) => {
  const fixtureRoot = mkdtempSync(resolve(tmpdir(), 'component-styling-'));
  t.after(() => rmSync(fixtureRoot, { recursive: true }));
  const directory = 'src/components/fixture';
  mkdirSync(resolve(fixtureRoot, directory), { recursive: true });
  const files = {
    'package.json': '{"version":"2.0.0"}',
    [`${directory}/fixture.component.yml`]: `name: Fixture
group: Components
status: experimental
props:
  properties:
    fixture__tone:
      type: string
      enum: [quiet, loud]
`,
    [`${directory}/fixture.twig`]: `
{% set fixture__base_class = fixture__base_class|default('fixture') %}
{% set classes = fixture__additional_classes|default([])|merge(['js-fixture', 'shared-surface']) %}
{% set fixture__attributes = {
  class: bem(fixture__base_class, [], '', classes),
  'data-fixture-tone': fixture__tone,
  'data-fixture-present': 'true',
} %}
<div {{ add_attributes(fixture__attributes) }}>
  {{ include('@components/fixture/_body.twig', { fixture__base_class: fixture__base_class }, with_context: false) }}
</div>
`,
    [`${directory}/_body.twig`]: `
{% set body_attributes = { class: bem('body', [], fixture__base_class, ['js-fixture__body']) } %}
<div {{ add_attributes(body_attributes) }}></div>
`,
    [`${directory}/fixture.js`]: `
const root = document.querySelector('.js-fixture');
root.style.setProperty('--fixture-height', '24px');
root.dataset.fixtureState = 'closed';
`,
    [`${directory}/fixture.stories.js`]: `
export default { title: 'Fixtures/Grouped Items' };
export const WrappedLinks = { name: 'Shorter label' };
`,
    [`${directory}/fixture.component.jsx`]:
      'export function Fixture() { return <div />; }',
    [`${directory}/fixture.stories.jsx`]: `
export default { title: 'Fixtures/Grouped Items', tags: ['autodocs', 'experimental'] };
export const React = { render: () => <Fixture /> };
`,
    [`${directory}/fixture.scss`]: `
.fixture {
  --fixture-inset: 1rem;
  --fixture-internal: 4px;
  padding: var(--fixture-inset);
  gap: var(--fixture-internal, 0);
  height: var(--fixture-height, 0);
  color: var(--fixture-ink, var(--clr-body));
  background: var(--fixture-fill, color-mix(in srgb, currentcolor 10%, transparent));
  @include layer-surface(var(--fixture-surface, var(--clr-layer)));

  &--compact { padding: 0; }
  &[data-fixture-state='open'] { color: var(--clr-link); }
}
`,
    [`${directory}/fixture.docs.js`]: `
export default { description: { component: \`
## Overview

### When to use

- Demonstrate public styling
  in a fixture.
- Provide a second use case.

### When not to use

- Write a guide for a real component instead.

### Compare components

- Leave this section out of the summary.

## Theming

Set \\\`--fixture-inset\\\` on the root to change the inset.

## Changes from 1.x
\` } };
`,
  };
  for (const [path, source] of Object.entries(files))
    writeFileSync(resolve(fixtureRoot, path), source);

  const fixtureIndexes = generateComponentIndexes(fixtureRoot);
  assert.match(
    fixtureIndexes[componentMapPath],
    /fixtures-grouped-items--wrapped-links/,
  );
  assert.ok(
    fixtureIndexes[componentMapPath].includes(
      '`data-fixture-state` (`closed`, `open`)',
    ),
  );
  const { components: fixture } = JSON.parse(
    fixtureIndexes[componentIndexPath],
  );
  const {
    components: [fixtureSummary],
  } = JSON.parse(fixtureIndexes[componentSummaryPath]);
  assert.deepEqual(fixture[0].react, {
    component: `${directory}/fixture.component.jsx`,
    story: `${directory}/fixture.stories.jsx`,
    status: 'experimental',
  });
  assert.deepEqual(fixtureSummary.react, fixture[0].react);
  assert.match(
    fixtureIndexes[componentMapPath],
    /fixtures-grouped-items--react/,
  );
  assert.deepEqual(fixtureSummary.whenToUse, [
    'Demonstrate public styling in a fixture.',
    'Provide a second use case.',
  ]);
  assert.deepEqual(fixtureSummary.whenNotToUse, [
    'Write a guide for a real component instead.',
  ]);
  assert.deepEqual(fixture[0].styling, {
    block: 'fixture',
    elements: ['fixture__body'],
    modifiers: ['fixture--compact'],
    dataAttributes: {
      'data-fixture-present': ['true'],
      'data-fixture-state': ['closed', 'open'],
      'data-fixture-tone': ['loud', 'quiet'],
    },
    customProperties: {
      '--fixture-fill': 'color-mix(in srgb, currentcolor 10%, transparent)',
      '--fixture-ink': 'var(--clr-body)',
      '--fixture-inset': '1rem',
      '--fixture-surface': 'var(--clr-layer)',
    },
    hooks: ['js-fixture', 'js-fixture__body'],
    sharedClasses: ['shared-surface'],
  });
});

test('the index records control hooks read through the Air forms library', () => {
  for (const name of ['forms', 'form-input', 'search']) {
    const { styling } = components.find((component) => component.name === name);
    for (const hook of [
      '--forms-background-color',
      '--forms-border-radius',
      '--forms-control-border',
      '--forms-padding',
    ]) {
      assert.equal(styling.customPropertyLayers[hook], 'skin');
      assert.deepEqual(styling.customPropertySkins[hook], ['air', 'classic']);
    }
  }
});

test('the index includes hooks passed as Sass mixin arguments', () => {
  const { styling } = components.find(({ name }) => name === 'stats-group');
  const hook = '--stats-group-duration';
  assert.equal(
    styling.customProperties[hook],
    'var(--mo-duration-entrance, var(--mo-duration))',
  );
  assert.equal(styling.customPropertyLayers[hook], 'skin');
  assert.deepEqual(styling.customPropertySkins[hook], ['air', 'classic']);
  const { styling: video } = components.find(({ name }) => name === 'video');
  assert.deepEqual(video.customPropertySkins['--video-background-color-play'], [
    'air',
    'classic',
  ]);
});

test('the index describes Offcanvas and Teaser styling', () => {
  const { styling: offcanvas } = components.find(
    ({ name }) => name === 'offcanvas',
  );
  assert.equal(offcanvas.block, 'offcanvas');
  assert.ok(offcanvas.elements.includes('offcanvas__dialog'));
  assert.ok(offcanvas.hooks.includes('js-offcanvas__trigger'));
  assert.deepEqual(offcanvas.dataAttributes['data-offcanvas-type'], [
    'modal',
    'pane',
  ]);
  assert.equal(
    offcanvas.customProperties['--offcanvas-modal-width'],
    'var(--local-offcanvas-modal-width, 48rem)',
  );
  assert.equal(
    offcanvas.customPropertyLayers['--offcanvas-modal-width'],
    'structure',
  );
  assert.deepEqual(offcanvas.customProperties['--offcanvas-background'], [
    '#{glass.paint(regular)}',
    'var(--clr-background)',
    'var(--clr-layer)',
  ]);
  assert.deepEqual(offcanvas.customPropertySkins['--offcanvas-background'], [
    'air',
    'classic',
  ]);
  assert.equal(
    offcanvas.customPropertySkins['--offcanvas-modal-width'],
    undefined,
  );

  const { styling: teaser } = components.find(({ name }) => name === 'teaser');
  assert.ok(teaser.elements.includes('teaser__heading-link'));
  assert.ok(teaser.elements.includes('teaser__actions'));
  assert.deepEqual(teaser.dataAttributes['data-teaser-media'], ['plain-image']);
  assert.deepEqual(teaser.dataAttributes['data-teaser-style'], [
    'card',
    'framed',
    'minimal',
    'postcard',
    'spotlight',
  ]);
  assert.deepEqual(teaser.customProperties['--teaser-background'], [
    '#{$paint}',
    '#{glass.paint($surface)}',
    'transparent',
    'var(--clr-background)',
    'var(--clr-layer)',
    'var(--local-teaser-solid-paint, var(--clr-background))',
  ]);
  assert.deepEqual(teaser.customPropertySkins['--teaser-background'], [
    'air',
    'classic',
  ]);
  assert.deepEqual(teaser.customProperties['--teaser-glow'], [
    'none',
    'var(--local-teaser-glow-image)',
  ]);
  assert.deepEqual(teaser.customPropertySkins['--teaser-glow'], [
    'air',
    'classic',
  ]);
  assert.ok(!('--teaser-media-ratio' in teaser.customProperties));
});

test('the index includes styling for layout primitives', () => {
  assert.deepEqual(
    layouts.map(({ name }) => name),
    ['container', 'grid', 'placeholder'],
  );
  const { styling: container } = layouts[0];
  assert.equal(container.block, 'container');
  assert.ok(container.elements.includes('container__inner'));
  assert.ok(container.dataAttributes['data-component-width'].includes('wide'));
  assert.ok(
    container.dataAttributes['data-component-texture'].includes('waves'),
  );
  assert.deepEqual(container.dataAttributes['data-component-gradient'], [
    'option-1',
    'option-2',
    'option-3',
  ]);
  assert.ok('--content-width-wide' in container.customProperties);
});

test('component template includes are declared as system dependencies', () => {
  const issues = manifest.variants.flatMap(missingDependencies);
  assert.equal(issues.length, 0, issues.join('\n'));
});

test('every component that includes Base declares its dependency', () => {
  const variant = structuredClone(manifest.variants[0]);
  const base = 'navigation/base';
  const directories = new Set(
    components
      .filter(({ includes }) => includes.includes('base'))
      .map(({ path }) => path),
  );
  const extenders = getComponentEntries(variant)
    .filter(({ directory }) => directories.has(directory))
    .map(({ entry }) => entry);
  assert.ok(extenders.length > 0);
  for (const entry of extenders) {
    entry.dependency = entry.dependency.filter((name) => name !== base);
  }
  assert.deepEqual(
    missingDependencies(variant).sort(),
    extenders
      .map(({ name }) => `system.emulsify.json: ${name} must depend on ${base}`)
      .sort(),
  );
});
