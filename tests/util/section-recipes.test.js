/**
 * @file Verifies the reusable Twig examples render using public template references.
 */

import { globSync, readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { recipes } from '../../src/storybook/examples/sections-recipes.component.js';
import { createTwigTestRenderer } from '../helpers/twig.js';

const directory = new URL(
  '../../src/storybook/examples/sections/',
  import.meta.url,
);
const { layouts } = JSON.parse(
  readFileSync(
    new URL('../../src/components/components.json', import.meta.url),
    'utf8',
  ),
);
const layoutReferences = new Map(
  layouts.map(({ name }) => [name, `@layout/${name}/${name}.twig`]),
);
const headings = {
  faq: 'Frequently asked questions',
  features: 'Explore Earth from orbit',
  contact: 'Contact the museum',
  'newsletter-sign-up': 'Get the museum newsletter',
  'logo-grid': 'Project logos',
  testimonials: 'What visitors say',
  'article-list': 'Field notes',
  'empty-results': 'No results found',
  'not-found': 'Page not found',
  'server-error': 'Something went wrong',
};

const { loadTemplate } = createTwigTestRenderer();

test('every recipe template has an example and documented dependencies', () => {
  const files = globSync('*.twig', { cwd: fileURLToPath(directory) });
  expect(files.map((file) => basename(file, '.twig')).sort()).toEqual(
    Object.keys(recipes).sort(),
  );
});

test.each(Object.entries(recipes))(
  '%s uses public includes and renders',
  (id, recipe) => {
    const source = readFileSync(
      new URL(`${id}.twig`, directory),
      'utf8',
    ).replace(/\{#[\s\S]*?#\}/g, '');
    const calls =
      /(?:\binclude\s*\(\s*|{%-?\s*(?:include|embed|import|extends|use|from)\s+)(?:(['"])([^'"]+)\1)?/g;
    const imported = [...source.matchAll(calls)].map((match) => match[2]);
    const documented = recipe.components.map(
      (name) => layoutReferences.get(name) ?? `emulsify-ui-kit:${name}`,
    );
    expect(new Set(imported)).toEqual(new Set(documented));

    const document = new DOMParser().parseFromString(
      loadTemplate(`@examples/examples/sections/${id}.twig`)({}),
      'text/html',
    );
    // Pasted recipes without Storybook's globals inherit their page colors.
    for (const section of document.body.children) {
      expect(section.hasAttribute('data-component-colorway')).toBe(false);
    }
    const contentHeadings = [...document.querySelectorAll('h1, h2, h3')].map(
      (heading) => heading.textContent.trim(),
    );
    expect(contentHeadings).toContain(headings[id]);
  },
);
