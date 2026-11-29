/**
 * @file Snapshots normalized Twig markup for components, layout, and Storybook examples.
 */

import { globSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { registerTwigExtensions } from '@emulsify/core/extensions/twig';
import { renderTwig } from '@emulsify/core/storybook';
import { createTwigIncludeFunction } from '@emulsify/core/storybook/twig/include-function';
import { load } from 'js-yaml';

import { argsFromSchema } from '../../src/util/argsFromSchema.js';

const { jest } = import.meta;
const root = fileURLToPath(new URL('../../', import.meta.url));
const require = createRequire(import.meta.url);
const requireCore = createRequire(
  require.resolve('@emulsify/core/package.json'),
);
const { renderToStaticMarkup } = requireCore('react-dom/server');
const glob = (patterns) => globSync(patterns, { cwd: root }).sort();
const read = (file) => readFileSync(resolve(root, file), 'utf8');
const readYaml = (file) => load(read(file));

const twig = registerTwigExtensions(requireCore('twig').factory());
const namespaces = {
  assets: resolve(root, 'assets'),
  base: resolve(root, 'src/base'),
  components: resolve(root, 'src/components'),
  examples: resolve(root, 'src/storybook'),
  layout: resolve(root, 'src/layout'),
  util: resolve(root, 'src/util'),
};

twig.extendFunction('source', (path) => {
  try {
    return read(path.replace(/^@assets\//, 'assets/'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return '';
  }
});

const templates = new Map(
  glob('src/**/*.twig').map((file) => {
    const path = resolve(root, file);
    const template = twig.twig({
      id: path,
      path,
      data: read(file),
      namespaces,
      allowInlineIncludes: true,
      rethrow: true,
    });
    return [path, (args) => template.render(args)];
  }),
);

twig.extendFunction(
  'include',
  createTwigIncludeFunction((file) => {
    const [, namespace, path] = /^@(\w+)\/(.+)$/.exec(file) ?? [];
    return namespace && templates.get(resolve(namespaces[namespace], path));
  }),
);

// These snapshots capture Storybook's Twig.js markup, including Core's
// cleaning of class names. Verify caller classes such as Tailwind utilities
// in Drupal, which preserves classes as given.
function normalize(markup) {
  const template = document.createElement('template');
  template.innerHTML = markup;

  for (const element of template.content.querySelectorAll('*')) {
    const attributes = element
      .getAttributeNames()
      .sort()
      .map((name) => [
        name,
        name === 'class'
          ? element.getAttribute(name).trim().split(/\s+/u).sort().join(' ')
          : element.getAttribute(name),
      ]);

    for (const [name] of attributes) element.removeAttribute(name);
    for (const [name, value] of attributes) element.setAttribute(name, value);
  }

  const text = document.createTreeWalker(
    template.content,
    NodeFilter.SHOW_TEXT,
  );
  const whitespace = [];
  while (text.nextNode()) {
    const node = text.currentNode;
    if (node.parentElement?.closest('pre, textarea, style, script')) continue;
    if (/^\s*\n\s*$/u.test(node.data)) whitespace.push(node);
    else node.data = node.data.replace(/\s+/gu, ' ');
  }
  for (const node of whitespace) node.remove();
  return template.content;
}

// Twig's set tag writes back to the passed context.
const fresh = (args) => JSON.parse(JSON.stringify(args));

const componentSchemas = [
  ...glob('src/components/**/*.component.yml'),
  ...glob('src/layout/*/*.yml').filter(
    (file) => basename(file, '.yml') === basename(dirname(file)),
  ),
];

for (const schemaFile of componentSchemas) {
  const name = basename(dirname(schemaFile));
  const { props } = readYaml(schemaFile);
  const args = argsFromSchema(props);
  const template = templates.get(
    resolve(root, dirname(schemaFile), name + '.twig'),
  );
  const propsMap = props.properties ?? {};
  const attributesProp = name.replaceAll('-', '_') + '__attributes';
  // The video template requires a playable source before it emits a wrapper.
  const videoSources =
    name === 'video'
      ? {
          video__sources: [{ src: '/media/example.mp4', type: 'video/mp4' }],
          video__embed_url: 'https://example.com/video',
        }
      : {};

  describe(schemaFile, () => {
    test('schema args', () => {
      expect(normalize(template(fresh(args)))).toMatchSnapshot();
    });

    for (const [prop, { enum: values = [] }] of Object.entries(propsMap)) {
      for (const value of values) {
        test(`${prop} = ${JSON.stringify(value)}`, () => {
          expect(
            normalize(
              template(fresh({ ...args, ...videoSources, [prop]: value })),
            ),
          ).toMatchSnapshot();
        });
      }
    }

    test('CMS attributes', () => {
      const attributes = {
        id: 'cms-region',
        'data-cms-region': 'provided',
        class: 'contextual-region',
      };
      const context = fresh({
        ...args,
        ...videoSources,
        [attributesProp]: attributes,
      });
      const markup = normalize(template(context));
      const outer = markup.firstElementChild;
      expect(outer?.id).toBe('cms-region');
      expect(outer?.classList.contains('contextual-region')).toBe(true);
      expect(outer?.getAttribute('data-cms-region')).toBe('provided');
      expect(markup.querySelectorAll('#cms-region')).toHaveLength(1);
      expect(markup).toMatchSnapshot();
    });
  });
}

// Jest supplies the same text modules that Vite provides to the stories.
for (const [path, render] of templates) {
  jest.unstable_mockModule(path, () => ({ default: render }));
}
for (const file of glob('src/**/*.{json,yml}')) {
  const data = readYaml(file);
  jest.unstable_mockModule(resolve(root, file), () => ({
    ...data,
    default: data,
  }));
}

const storyFiles = [
  ...glob('src/{base,storybook,util}/**/*.stories.js'),
  ...glob('src/components/**/examples/*.stories.js'),
  'src/components/forms/forms.stories.js',
];

globalThis.Drupal = { behaviors: {} };
for (const storyFile of storyFiles) {
  const { default: meta, ...stories } = await import(resolve(root, storyFile));
  describe(meta.title, () => {
    for (const [name, story] of Object.entries(stories)) {
      test(name, () => {
        const render = story.render ?? meta.render;
        const args = fresh({ ...meta.args, ...story.args });
        const markup = renderToStaticMarkup(
          render(args, { viewMode: 'story' }),
        );
        expect(markup).not.toContain(
          'An error occurred whilst rendering Twig story',
        );
        expect(normalize(markup)).toMatchSnapshot();
      });
    }
  });
}

test('Welcome', () => {
  // Welcome.mdx renders cover.twig with no args.
  const cover = templates.get(
    resolve(root, 'src/storybook/welcome/cover.twig'),
  );
  expect(
    normalize(renderToStaticMarkup(renderTwig(cover)({}))),
  ).toMatchSnapshot();
});
