/**
 * @file Snapshots normalized Twig markup for components, layout, and Storybook examples.
 */

import { globSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { renderTwig } from '@emulsify/core/storybook';
import { load } from 'js-yaml';

import { argsFromSchema } from '../../src/util/argsFromSchema.js';
import {
  mockStoryModules,
  renderToStaticMarkup,
} from '../helpers/storybook.js';
import { createTwigTestRenderer } from '../helpers/twig.js';
import { createPropChecks } from './props.js';
import { compareRenderResults, serializeMarkup } from './render-results.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const glob = (patterns) => globSync(patterns, { cwd: root }).sort();
const read = (file) => readFileSync(resolve(root, file), 'utf8');
const readYaml = (file) => load(read(file));

let activeIncludes;
const { templates, loadTemplate, compileTemplate } = createTwigTestRenderer({
  onComponentInclude(include) {
    activeIncludes?.push(include);
  },
});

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
const schemas = new Map(
  componentSchemas.map((file) => [file, readYaml(file).props]),
);
const checkProps = createPropChecks(schemas);
const casesFile = process.env.EMULSIFY_RENDER_CASES_FILE;
const resultsFile = process.env.EMULSIFY_RENDER_RESULTS_FILE;
const renderCases = casesFile && !resultsFile ? [] : null;
const includePairs = new Set();
let includeCount = 0;

function enumCases(args, props) {
  return Object.entries(props).flatMap(([prop, definition]) => {
    if (/__(?:image|video|logo)$/u.test(prop)) {
      return Object.entries(definition.properties ?? {}).flatMap(
        ([key, { enum: values = [] }]) =>
          // Retain the case names used before media props were grouped.
          values.map((value) => [
            `${prop}__${key}`,
            value,
            { [prop]: { ...args[prop], [key]: value } },
          ]),
      );
    }
    return (definition.enum ?? []).map((value) => [
      prop,
      value,
      { [prop]: value },
    ]);
  });
}

for (const [schemaFile, props] of schemas) {
  const name = basename(dirname(schemaFile));
  const args = argsFromSchema(props);
  const isLayout = schemaFile.startsWith('src/layout/');
  const template = loadTemplate(
    isLayout ? `@layout/${name}/${name}.twig` : `emulsify-ui-kit:${name}`,
  );
  const propsMap = props.properties ?? {};
  const block = name.replaceAll('-', '_');
  const attributesProp = `${block}__attributes`;
  const baseClass = propsMap[`${block}__base_class`].default;
  // The video template requires a playable source before it emits a wrapper.
  const videoSources =
    name === 'video'
      ? {
          video__sources: [{ src: '/media/example.mp4', type: 'video/mp4' }],
          video__embed_url: 'https://example.com/video',
        }
      : {};

  function renderCase(label, props, validateIncludes = false) {
    const includes = [];
    if (!isLayout && validateIncludes) activeIncludes = includes;
    let markup;
    try {
      markup = normalize(template(fresh(props)));
    } finally {
      activeIncludes = undefined;
    }
    for (const { component } of includes) {
      includePairs.add(`${name} → ${component}`);
    }
    includeCount += includes.length;
    if (includes.length)
      expect(includes.map(checkProps.include).filter(Boolean)).toEqual([]);
    if (!isLayout && renderCases) {
      renderCases.push({
        component: name,
        label,
        props,
        html: serializeMarkup(markup),
      });
    }
    return markup;
  }

  describe(schemaFile, () => {
    test('schema args', () => {
      expect(renderCase('schema args', args, true)).toMatchSnapshot();
    });

    test.each([
      ['blockname', 'parent'],
      ['base_class', 'renamed'],
    ])('%s = %s', (prop, value) => {
      const context = fresh({
        ...args,
        ...videoSources,
        [`${block}__${prop}`]: value,
      });
      const markup = renderCase(`${prop} = ${value}`, context);
      // Sections and media can wrap the BEM root in a structural element.
      const defaults = normalize(template(fresh({ ...args, ...videoSources })));
      const defaultElements = [...defaults.querySelectorAll('*')];
      const rootIndex = defaultElements.findIndex((element) =>
        element.classList.contains(baseClass),
      );
      const rootElement = markup.querySelectorAll('*')[rootIndex];
      expect(rootElement).toBeDefined();
      if (prop === 'blockname') {
        expect(rootElement.classList.contains(`${value}__${baseClass}`)).toBe(
          true,
        );
        expect(rootElement.classList.contains(baseClass)).toBe(true);
      } else {
        expect(rootElement.classList.contains(value)).toBe(true);
        const nested = normalize(
          template(fresh({ ...context, [`${block}__blockname`]: 'parent' })),
        );
        const nestedRoot = nested.querySelectorAll('*')[rootIndex];
        expect(nestedRoot.classList.contains(`parent__${value}`)).toBe(true);
        expect(nestedRoot.classList.contains(value)).toBe(true);
        for (const render of [markup, nested]) {
          const stockClasses = [...render.querySelectorAll('[class]')].flatMap(
            (element) =>
              [...element.classList].filter(
                (part) =>
                  part === baseClass ||
                  part.startsWith(`${baseClass}__`) ||
                  part.startsWith(`${baseClass}--`),
              ),
          );
          expect(stockClasses).toEqual([]);
        }
      }
      expect(markup).toMatchSnapshot();
    });

    for (const [prop, value, overrides] of enumCases(args, propsMap)) {
      const label = `${prop} = ${JSON.stringify(value)}`;
      test(label, () => {
        const markup = renderCase(
          label,
          { ...args, ...videoSources, ...overrides },
          true,
        );
        if (prop === 'container__intro__position') {
          // The position can reorder the intro, but must preserve its markup.
          const expected = normalize(template(fresh(args)));
          const intro = expected.querySelector('.container__intro');
          expect(intro).not.toBeNull();
          if (value === 'after') intro.parentElement.append(intro);
          expect(serializeMarkup(markup)).toBe(serializeMarkup(expected));
        } else {
          expect(markup).toMatchSnapshot();
        }
      });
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
      const markup = renderCase('CMS attributes', context);
      const outer = markup.firstElementChild;
      expect(outer?.id).toBe('cms-region');
      expect(outer?.classList.contains('contextual-region')).toBe(true);
      expect(outer?.getAttribute('data-cms-region')).toBe('provided');
      expect(markup.querySelectorAll('#cms-region')).toHaveLength(1);
      expect(markup).toMatchSnapshot();
    });
  });
}

test('prop defaults and examples match their schemas', () => {
  const { count, issues } = checkProps.samples();
  expect(issues).toEqual([]);
  console.info(`Validated ${count} schema prop defaults and examples.`);
});

test('reports unknown image keys on included components', () => {
  const issue = checkProps.include({
    parent: 'test',
    component: 'media-box',
    context: { media_box__image: { scr: '/camera.png' } },
  });

  expect(issue).toContain(
    'data/media_box__image must NOT have additional properties',
  );
});

test('rejects a wrong type for a required prop passed by include', () => {
  const includes = [];
  activeIncludes = includes;
  try {
    compileTemplate(read('tests/fixtures/invalid-include.twig')).render({});
  } finally {
    activeIncludes = undefined;
  }
  expect(includes).toHaveLength(1);
  expect(checkProps.include(includes[0])).toMatch(
    /heading__content.*must be string,object/,
  );
});

test('accepts a Drupal empty object prop and ignores undeclared inputs', () => {
  const props = {
    type: 'object',
    required: ['example__attributes'],
    additionalProperties: false,
    properties: { example__attributes: { type: ['object', 'null'] } },
  };
  const checks = createPropChecks([['example.component.yml', props]]);
  expect(
    checks.include({
      parent: 'fixture',
      component: 'example',
      context: { example__attributes: [], undeclared: 'ignored' },
    }),
  ).toBeNull();
});

afterAll(() => {
  if (includeCount) {
    console.info(
      `Validated ${includeCount} nested props across ${includePairs.size} root-component/child pairs.`,
    );
  }
  if (renderCases) {
    writeFileSync(casesFile, JSON.stringify(renderCases) + '\n');
    console.info(`Exported ${renderCases.length} component render cases.`);
  }
  if (resultsFile) compareRenderResults(casesFile, resultsFile, normalize);
});

mockStoryModules(templates);

const storyFiles = [
  ...glob('src/{base,storybook,util}/**/*.stories.js'),
  ...glob('src/components/**/examples/*.stories.js'),
  'src/components/forms/forms.stories.js',
];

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
  const cover = templates.get(
    resolve(root, 'src/storybook/welcome/cover.twig'),
  );
  const { version } = JSON.parse(read('package.json'));
  expect(
    normalize(
      renderToStaticMarkup(renderTwig(cover)({ cover__version: version })),
    ),
  ).toMatchSnapshot();
});
