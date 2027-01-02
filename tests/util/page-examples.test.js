/**
 * @file Verifies that Examples consists of complete pages built from public templates.
 */

import { globSync, readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import {
  mockStoryModules,
  renderToStaticMarkup,
} from '../helpers/storybook.js';
import { createTwigTestRenderer } from '../helpers/twig.js';

const root = resolve(import.meta.dirname, '../..');
const examples = resolve(root, 'src/storybook/examples');
const { components, layouts } = JSON.parse(
  readFileSync(resolve(root, 'src/components/components.json'), 'utf8'),
);
const publicReferences = new Map([
  // Tabs exposes this panel template for the documented panels slot.
  ['@components/tabs/_tabs-panel.twig', 'tabs'],
  ...components.map(({ name }) => [`emulsify-ui-kit:${name}`, name]),
  ...layouts.map(({ name }) => [`@layout/${name}/${name}.twig`, name]),
]);
const partials = new Set([
  ...globSync('**/_*.twig', { cwd: examples }).map(
    (file) => `@examples/examples/${file}`,
  ),
  '@components/teaser/examples/_teaser-grid.twig',
]);

const { templates } = createTwigTestRenderer();
mockStoryModules(templates);
const { exampleDocsLink } =
  await import('../../src/storybook/examples/example-docs-links.component.js');

test.each(globSync('**/*.twig', { cwd: examples }))(
  '%s uses public components, layouts or example partials',
  async (file) => {
    const source = readFileSync(resolve(examples, file), 'utf8').replace(
      /\{#[\s\S]*?#\}/g,
      '',
    );
    const calls =
      /(?:\binclude\s*\(\s*|{%-?\s*(?:include|embed|import|extends|use|from)\s+)(?:(['"])([^'"]+)\1)?/g;
    const dependencies = new Set();
    for (const [, , reference] of source.matchAll(calls)) {
      if (partials.has(reference)) continue;
      expect(publicReferences.has(reference)).toBe(true);
      dependencies.add(publicReferences.get(reference));
    }

    if (basename(file).startsWith('_')) return;
    const story = file.replace(/\.twig$/u, '.stories.js');
    const { default: meta } = await import(resolve(examples, story));
    const page = document.createElement('div');
    page.innerHTML = renderToStaticMarkup(
      meta.render({}, { viewMode: 'story', globals: meta.globals }),
    );
    for (const landmark of ['header', 'main', 'main h1', 'footer']) {
      expect(page.querySelectorAll(landmark)).toHaveLength(1);
    }
    expect(page.querySelector('.placeholder')).toBeNull();

    // Home has no Docs page. The remaining pages list their direct includes.
    if (file === 'home.twig') return;
    const description = meta.parameters.docs.description.component;
    for (const dependency of dependencies) {
      expect(description).toContain(exampleDocsLink(dependency).href);
    }
  },
);
