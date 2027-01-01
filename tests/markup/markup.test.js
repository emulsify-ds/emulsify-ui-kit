/**
 * @file Snapshots normalized Twig markup for components, layout, and Storybook examples.
 */

import { globSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { renderTwig } from '@emulsify/core/storybook';
import { load } from 'js-yaml';
import { toId } from 'storybook/internal/csf';

import { componentPreviews } from '../../scripts/storybook-cases.mjs';
import { argsFromSchema } from '../../src/util/argsFromSchema.js';
import {
  bannerGradients,
  containerGradients,
  emptyResults,
  highlightTags,
} from '../../src/util/storybook-section-states.js';
import {
  expectNoColorwayControls,
  mockStoryModules,
  renderToStaticMarkup,
} from '../helpers/storybook.js';
import { createTwigTestRenderer } from '../helpers/twig.js';
import { createPropChecks, markupPropPaths } from './props.js';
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
  // Ordinary theme installs lack Canvas and its image schema. Exercise the
  // extra through its stories below, outside the shared CMS render fixtures.
  ...glob('src/components/**/*.component.yml').filter(
    (file) => !file.startsWith('src/components/canvas/'),
  ),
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
// Keep the kit's snapshots intact. Export the same cases for a structure-only
// starter using its generated default and variation-only colorway props.
const colorwayMacros = process.env.EMULSIFY_SYSTEM_COLORWAYS;
const systemRenderer =
  renderCases && colorwayMacros
    ? createTwigTestRenderer({ colorwayMacros })
    : null;

function systemProps(props, schema) {
  const result = { ...props };
  for (const [key, value] of Object.entries(props)) {
    if (!key.endsWith('__colorway') || !value) continue;
    result[key] = null;
    const variation = key + '__variation';
    if (schema.properties[variation]) result[variation] ??= 'light';
  }
  return result;
}

const includePairs = new Set();
let includeCount = 0;

const markupProbe = '<em>Markup & text</em>';
const markupProbes = {
  comments: {
    comments__items: [
      {
        id: 'comment-1',
        author: { name: 'Jen' },
        content: markupProbe,
        items: [
          { id: 'comment-2', author: { name: 'Sam' }, content: markupProbe },
        ],
      },
    ],
  },
  disclosure: {
    disclosure__summary: 'Markup probe',
    disclosure__style: 'show-more',
    disclosure__excerpt: markupProbe,
    disclosure__content: markupProbe,
  },
  embed: {
    embed__iframe:
      '<iframe title="Markup probe" src="https://example.com/player"></iframe>',
  },
  'media-box': { media_box__text: markupProbe },
  'process-list': {
    process_list__text: markupProbe,
    process_list__items: [{ heading: 'Markup probe', content: markupProbe }],
  },
  slider: {
    slider__items: [{ content: markupProbe }],
    slider__controls: 'none',
  },
};

function escapeMarkupProps(props, paths) {
  const escaped = fresh(props);
  const encoder = document.createElement('div');
  for (const path of paths) {
    const parent = path
      .slice(0, -1)
      .reduce((value, key) => value[key], escaped);
    const key = path.at(-1);
    encoder.textContent = parent[key];
    parent[key] = encoder.innerHTML;
  }
  return escaped;
}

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

function checkIncludes(name, render) {
  const includes = [];
  activeIncludes = includes;
  let markup;
  try {
    markup = render();
  } finally {
    activeIncludes = undefined;
  }
  for (const { component } of includes)
    includePairs.add(`${name} → ${component}`);
  includeCount += includes.length;
  if (includes.length)
    expect(includes.map(checkProps.include).filter(Boolean)).toEqual([]);
  return markup;
}

for (const [schemaFile, schema] of schemas) {
  const name = basename(dirname(schemaFile));
  const args = argsFromSchema(schema);
  const isLayout = schemaFile.startsWith('src/layout/');
  const templateName = isLayout
    ? `@layout/${name}/${name}.twig`
    : `emulsify-ui-kit:${name}`;
  const template = loadTemplate(templateName);
  const propsMap = schema.properties ?? {};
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

  function renderCase(label, props, validateIncludes = false, comparison) {
    const render = () => normalize(template(fresh(props)));
    const markup =
      !isLayout && validateIncludes ? checkIncludes(name, render) : render();
    if (renderCases && (!isLayout || comparison?.includeLayout)) {
      const inputs = systemRenderer ? systemProps(props, schema) : props;
      const output = systemRenderer
        ? normalize(systemRenderer.loadTemplate(templateName)(fresh(inputs)))
        : markup;
      if (systemRenderer) {
        for (const section of output.querySelectorAll(
          '[data-component-colorway]',
        )) {
          expect(section.dataset.componentColorway.trim()).toMatch(
            /^(light|dark)$/u,
          );
        }
      }
      const html = serializeMarkup(output);
      renderCases.push({
        component: name,
        label,
        template: isLayout ? templateName : undefined,
        props: inputs,
        html,
        markupPaths:
          comparison?.plainHtml !== undefined
            ? []
            : markupPropPaths(schema, inputs),
        expectedPhpHtml: comparison
          ? (comparison.plainHtml ?? html)
          : undefined,
      });
    }
    return markup;
  }

  describe(schemaFile, () => {
    test('schema args', () => {
      expect(renderCase('schema args', args, true)).toMatchSnapshot();
    });

    const colorwayProp = block + '__colorway';
    if (propsMap[colorwayProp]) {
      test('selects the requested pair on one Container', () => {
        const selection = {
          ...args,
          [colorwayProp]: 'blue-plate',
          [colorwayProp + '__variation']: 'dark',
        };
        const markup = renderCase(
          'explicit colorway',
          selection,
          true,
          isLayout ? { includeLayout: true } : undefined,
        );
        const scopes = markup.querySelectorAll('[data-component-colorway]');
        expect(scopes).toHaveLength(1);
        expect(scopes[0].classList.contains('js-container')).toBe(true);
        expect(scopes[0].dataset.componentColorway).toBe('blue-plate dark');
      });
    }

    if (isLayout && name === 'container') {
      test.each([
        ['no selection', {}, undefined],
        ['name alone', { container__colorway: 'sea-salt' }, 'sea-salt light'],
        [
          'variation alone',
          { container__colorway__variation: 'dark' },
          'cast-iron dark',
        ],
        ['retired name', { container__colorway: 'retired' }, 'cast-iron light'],
      ])('resolves the Container with %s', (label, overrides, scope) => {
        const markup = renderCase(label, { ...args, ...overrides }, true, {
          includeLayout: true,
        });
        expect(markup.firstElementChild.dataset.componentColorway).toBe(scope);
      });

      test.each([
        ['gradient', {}, 'cast-iron dark'],
        [
          'textured gradient',
          {
            container__colorway: 'sea-salt',
            container__colorway__variation: 'light',
            container__texture: 'waves',
          },
          'sea-salt dark',
        ],
        [
          'contained gradient',
          { container__colorway: 'pilot-light', container__style: 'contained' },
          'pilot-light dark',
        ],
      ])('renders the Container %s', (label, overrides, colorway) => {
        const markup = renderCase(
          label,
          { ...args, ...overrides, container__gradient: 'option-1' },
          true,
          { includeLayout: true },
        );
        expect(markup.firstElementChild.dataset).toMatchObject({
          componentBg: 'true',
          componentGradient: 'option-1',
          componentColorway: colorway,
        });
        expect(markup).toMatchSnapshot();
      });
    }

    if (name === 'banner') {
      test.each([
        ['color-block', 'none'],
        ['color-block', 'waves'],
        ['overlay', 'none'],
        ['overlay', 'waves'],
      ])('renders the Banner %s gradient with texture %s', (style, texture) => {
        const markup = renderCase(
          style + ' gradient with texture ' + texture,
          {
            ...args,
            banner__style: style,
            banner__gradient: 'option-1',
            banner__texture: texture,
            banner__colorway: 'sea-salt',
            banner__colorway__variation: 'light',
          },
          true,
        );
        const section = markup.firstElementChild;
        expect(section.dataset).toMatchObject({
          componentBg: 'true',
          componentGradient: 'option-1',
          componentColorway: 'sea-salt dark',
        });
        expect(section.dataset.componentTexture).toBe(
          texture === 'none' ? undefined : texture,
        );
        expect(section.querySelector('.banner').dataset.bannerStyle).toBe(
          style,
        );
        expect(markup).toMatchSnapshot();
      });
    }

    if (name === 'hero' || name === 'teaser') {
      test('renders one optional pointer surface', () => {
        const props =
          name === 'hero'
            ? {
                hero__heading: 'Our workshops',
                hero__ctas: [
                  { content: 'Book', url: '/book' },
                  { content: 'Learn more', url: '/more' },
                ],
                hero__pointer_light: true,
              }
            : {
                teaser__heading: 'Our workshops',
                teaser__preset: 'navigation',
                teaser__style: 'card',
                teaser__url: '/workshops',
                teaser__pointer_light: true,
              };
        const markup = renderCase('pointer light', props, true, {});
        const surfaces = markup.querySelectorAll('[data-pointer-light]');
        expect(surfaces).toHaveLength(1);
        expect(
          surfaces[0].classList.contains(
            name === 'hero' ? 'js-hero__action' : 'js-teaser',
          ),
        ).toBe(true);
      });
    }

    if (name === 'hero') {
      // The enum cases use the schema's empty media. Exercise real includes
      // and require their HTML to match in both PHP renderers.
      test.each([
        [
          'overlay photo',
          {
            hero__height: 'full',
            hero__alignment: 'center',
            hero__media_position: 'bottom',
            hero__image: {
              src: '/garden.jpg',
              srcset: '/garden.jpg 1200w',
              width: 1200,
              height: 600,
            },
          },
          '.hero__media img[sizes="100vw"][fetchpriority="high"]',
        ],
        [
          'overlay video',
          {
            hero__media_type: 'video',
            hero__video: {
              background: true,
              poster: '/garden.jpg',
              sources: [{ src: '/garden.mp4', type: 'video/mp4' }],
            },
          },
          '[data-video-cover="true"] video[poster][muted][loop]',
        ],
        [
          'split photo',
          {
            hero__layout: 'split',
            hero__height: 'half',
            hero__image: {
              src: '/garden.jpg',
              alt: 'A garden in bloom',
              credit: 'Garden team',
            },
          },
          '.hero__media figure figcaption',
        ],
      ])(
        'renders a Hero with a layered background and %s',
        (label, props, selector) => {
          const markup = renderCase(
            label,
            {
              hero__heading: 'Visit the garden',
              hero__colorway: 'sea-salt',
              hero__gradient: 'option-1',
              hero__texture: 'waves',
              ...props,
            },
            true,
            {},
          );
          expect(markup.firstElementChild.dataset).toMatchObject({
            componentColorway: 'sea-salt dark',
            componentGradient: 'option-1',
            componentTexture: 'waves',
            heroLayout: props.hero__layout ?? 'overlay',
          });
          expect(markup.querySelector(selector)).not.toBeNull();
        },
      );
    }

    if (name === 'form-input') {
      test('renders extra attributes on the native field', () => {
        const markup = renderCase(
          'native control attributes',
          {
            form_input__label: 'Reference code',
            form_input__name: 'reference',
            form_input__help: 'Find the code on your receipt.',
            form_input__control_attributes: {
              'data-reference': 'receipt',
              maxlength: 12,
              spellcheck: 'false',
              'aria-describedby': 'receipt-status',
            },
          },
          true,
        );
        expect(markup).toMatchSnapshot();
      });
    }

    if (name === 'status') {
      test('renders a live region before the first update', () => {
        const markup = renderCase(
          'live region',
          {
            status__live: true,
            status__attributes: { id: 'copy-result' },
          },
          true,
        );
        expect(markup).toMatchSnapshot();
      });
    }

    const probe = markupProbes[name];
    if (probe) {
      test('trusted markup and plain strings have explicit PHP expectations', () => {
        const paths = markupPropPaths(schema, probe);
        expect(paths.length).toBeGreaterThan(0);
        // Twig.js has no autoescaper. Render with HTML entities for the expected
        // PHP output, while exporting the same original inputs in both cases.
        const plainHtml = serializeMarkup(
          normalize(template(escapeMarkupProps(probe, paths))),
        );
        const trusted = renderCase('trusted markup', probe, true, {});
        const plain = renderCase(
          'plain markup string (escapes in PHP)',
          probe,
          true,
          { plainHtml },
        );
        expect(serializeMarkup(plain)).toBe(serializeMarkup(trusted));
        expect(trusted.querySelectorAll('em, iframe')).toHaveLength(
          paths.length,
        );
        expect(serializeMarkup(trusted)).not.toBe(plainHtml);
      });
    }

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
          prop === 'container__gradient' ? { includeLayout: true } : undefined,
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

test('rejects the earlier Hero height in an include', () => {
  const issue = checkProps.include({
    parent: 'test',
    component: 'hero',
    context: { hero__heading: 'Visit the garden', hero__height: 'tall' },
  });
  expect(issue).toContain(
    'data/hero__height must be equal to one of the allowed values',
  );
});

test('rejects an uninstalled colorway on an included section', () => {
  const issue = checkProps.include({
    parent: 'test',
    component: 'text',
    context: { text__content: 'Example', text__colorway: 'retired' },
  });

  expect(issue).toContain(
    'data/text__colorway must be equal to one of the allowed values',
  );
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

function renderState(meta, state, colorwayVariation = 'light') {
  const args = fresh({ ...meta.args, ...state.args });
  expectNoColorwayControls(args, meta.argTypes);
  const id = toId(meta.title, meta.title.split('/').at(-1));
  expect(componentPreviews).toContainEqual(
    expect.objectContaining({ id, controls: state.args }),
  );
  const globals = { colorway: 'sea-salt', colorwayVariation, ...meta.globals };
  return normalize(
    renderToStaticMarkup(meta.render(args, { viewMode: 'docs', globals })),
  );
}

test('Banner and Container gradients force dark without an extra colorway scope', async () => {
  const { default: banner } =
    await import('../../src/components/banner/banner.stories.js');
  const { default: container, Container } =
    await import('../../src/layout/container/container.stories.js');
  function treatments(meta, states) {
    return states.map((state) => {
      const markup = renderState(meta, state);
      const scopes = markup.querySelectorAll('[data-component-colorway]');
      expect(scopes).toHaveLength(1);
      expect(scopes[0].dataset.componentColorway).toBe('sea-salt dark');
      expect(scopes[0].dataset.componentGradient).toBe('option-1');
      const style =
        markup.querySelector('[data-banner-style]')?.dataset.bannerStyle ??
        scopes[0].dataset.componentStyle;
      return [style, scopes[0].dataset.componentTexture];
    });
  }
  expect(treatments(banner, bannerGradients)).toEqual([
    ['color-block', undefined],
    ['color-block', 'waves'],
    ['overlay', undefined],
    ['overlay', 'waves'],
  ]);
  expect(
    treatments({ ...container, ...Container }, containerGradients),
  ).toEqual([
    ['none', undefined],
    ['none', 'waves'],
    ['contained', undefined],
  ]);
});

test('the accent control shows a Highlight tag in the selected colorway', async () => {
  const { default: tags } =
    await import('../../src/components/tags/tags.stories.js');
  const markup = renderState(tags, highlightTags, 'dark');
  for (const color of ['highlight', 'yellow']) {
    const tag = markup.querySelector(`[data-tag-color="${color}"]`);
    expect(
      tag.closest('[data-component-colorway]').dataset.componentColorway,
    ).toBe('sea-salt dark');
  }
});

test('empty search keeps the form and offers recovery actions in place of results and pagination', async () => {
  const { default: search } =
    await import('../../src/storybook/examples/pages/search-results.stories.js');
  const main = renderState(search, emptyResults).querySelector('main');
  expect(main.querySelector('#museum-search')).not.toBeNull();
  expect(main.querySelector('h2').textContent.trim()).toBe('No results found');
  expect(main.querySelectorAll('a[data-cta-variant]')).toHaveLength(2);
  expect(main.querySelector('[data-teaser-preset], .pager')).toBeNull();
});

const storyFiles = [
  ...glob('src/{base,storybook,util}/**/*.stories.js'),
  ...glob('src/components/canvas/**/*.stories.js'),
  ...glob('src/components/**/examples/*.stories.js'),
  'src/components/forms/forms.stories.js',
];

for (const storyFile of storyFiles) {
  const { default: meta, ...stories } = await import(resolve(root, storyFile));
  describe(meta.title, () => {
    for (const [name, story] of Object.entries(stories)) {
      const render = story.render ?? meta.render;
      if (
        meta.title.startsWith('Examples/') ||
        meta.title === 'Components/Teaser/Examples' ||
        meta.title.startsWith('Base/') ||
        meta.title === 'Guides/Icon Browser'
      ) {
        test(name + ' renders the effective colorway in Docs', () => {
          const args = fresh({ ...meta.args, ...story.args });
          expectNoColorwayControls(args, {
            ...meta.argTypes,
            ...story.argTypes,
          });
          const globals = {
            colorway: 'sea-salt',
            colorwayVariation: 'dark',
            ...meta.globals,
            ...story.globals,
          };
          const markup = normalize(
            renderToStaticMarkup(render(args, { viewMode: 'docs', globals })),
          );
          const sections = [
            ...markup.querySelectorAll('[data-component-colorway]'),
          ];
          expect(sections.length).toBeGreaterThan(0);
          expect(sections[0].dataset.componentColorway).toBe(
            meta.parameters?.hasPageMain ? 'cast-iron light' : 'sea-salt dark',
          );
          if (meta.title === 'Base/Colors') {
            const [light, dark] = args.sections;
            expect(
              sections.map((section) => section.dataset.componentColorway),
            ).toEqual([
              'sea-salt dark',
              light.colorway + ' light',
              dark.colorway + ' dark',
            ]);
          }
        });
      }
      test(name, () => {
        const args = fresh({ ...meta.args, ...story.args });
        const preview = () =>
          renderToStaticMarkup(render(args, { viewMode: 'story' }));
        const markup = storyFile.startsWith('src/components/canvas/')
          ? checkIncludes(basename(dirname(storyFile)), preview)
          : preview();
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
