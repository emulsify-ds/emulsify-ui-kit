/**
 * @file Verifies the controls and rendered variants of component and layout stories.
 */

import { globSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { load as parseYaml } from 'js-yaml';
import { storyNameFromExport, toId } from 'storybook/internal/csf';
import { fullPageStories } from '../../scripts/full-page-examples.mjs';
import {
  expectNoColorwayControls,
  mockStoryModules,
  renderToStaticMarkup,
} from '../helpers/storybook.js';
import { createTwigTestRenderer } from '../helpers/twig.js';

const root = resolve(import.meta.dirname, '../..');
const { colorways, defaultColorway } = JSON.parse(
  readFileSync(resolve(root, 'src/base/tokens/tokens.json'), 'utf8'),
);
const categories = ['Appearance', 'Content', 'Behavior'];
const lowercaseWords = new Set([
  'a',
  'and',
  'for',
  'in',
  'of',
  'on',
  'or',
  'the',
  'to',
  'with',
]);
const navigationNames = {
  Language: 'Language Navigation',
  Main: 'Main Menu',
  Section: 'Section Navigation',
  Social: 'Social Navigation',
};
const formInputsFile = 'src/components/forms/form-input/form-input.stories.js';
const ctaFile = 'src/components/cta/cta.stories.js';
const twigIds = new Map([
  [ctaFile, 'components-cta--cta'],
  ['src/components/icon/icon.stories.js', 'components-icon--icon'],
]);
const containerFile = 'src/layout/container/container.stories.js';
const kitchenSinkFile = 'src/components/forms/forms.stories.js';
const formInputStories = [
  'Checkbox',
  'Color',
  'File',
  'Radio',
  'Range',
  'Select',
  'Textarea',
  'Textfield',
];
const teaserExamplesFile =
  'src/components/teaser/examples/teaser-examples.stories.js';
const teaserBackgroundsName = 'On backgrounds';
const teaserGridStories = ['Workshops', 'Resources'];
const teaserExampleTreatments = {
  Event: {
    preset: 'event',
    style: 'minimal',
    layout: 'inline',
    'media-shape': 'square',
    'media-alignment': 'left',
  },
  'News Post': {
    style: 'postcard',
    layout: 'stacked',
    'media-shape': 'landscape',
  },
  Profile: {
    preset: 'profile',
    style: 'card',
    layout: 'inline',
    'media-shape': 'circle',
  },
  Resource: { style: 'framed', layout: 'stacked', 'media-shape': 'portrait' },
  'Search Result': {
    preset: 'result',
    style: 'minimal',
    layout: 'inline',
    'media-shape': 'square',
    'media-alignment': 'right',
  },
};

function expectTeaserBackgrounds(markup, { colorway, colorwayVariation }) {
  const preview = document.createElement('template');
  preview.innerHTML = markup;
  const bands = [...preview.content.querySelectorAll('section')];
  expect(
    bands.map(({ id, dataset }) => [
      id,
      dataset.componentColorway,
      dataset.componentTexture,
      dataset.componentGradient,
    ]),
  ).toEqual([
    [
      'section-teasers-plain',
      `${colorway} ${colorwayVariation}`,
      undefined,
      undefined,
    ],
    [
      'section-teasers-texture',
      `${colorway} ${colorwayVariation}`,
      'waves',
      undefined,
    ],
    ['section-teasers-gradient', `${colorway} dark`, 'waves', 'option-1'],
    ['section-teasers-dark', `${colorway} dark`, undefined, undefined],
  ]);
  for (const style of ['minimal', 'framed', 'card', 'postcard', 'spotlight']) {
    expect(markup).toContain(`data-teaser-style="${style}"`);
  }
  for (const preset of ['event', 'navigation', 'profile', 'result']) {
    expect(markup).toContain(`data-teaser-preset="${preset}"`);
  }
}

function isTitleCase(label) {
  return (
    typeof label === 'string' &&
    label.trim() !== '' &&
    !label.includes('_') &&
    label
      .split(/[\s/-]+/u)
      .every((word) => !/^\p{Ll}/u.test(word) || lowercaseWords.has(word))
  );
}

function controlType({ control }) {
  return typeof control === 'object' ? control?.type : control;
}

function variantArgs(args, argTypes, key, value) {
  const condition = argTypes[key].if;
  if (!condition) return { ...args, [key]: value };

  const { arg, eq, neq, truthy } = condition;
  const otherValue = [
    args[arg],
    ...(argTypes[arg].options ?? [true, false]),
  ].find((candidate) => {
    if (Object.hasOwn(condition, 'eq')) return candidate === eq;
    if (Object.hasOwn(condition, 'neq')) return candidate !== neq;
    return Boolean(candidate) === (truthy ?? true);
  });
  return { ...args, [arg]: otherValue, [key]: value };
}

const { templates, loadTemplate } = createTwigTestRenderer();
mockStoryModules(templates);
const { initSkinPreview } =
  await import('../../src/base/skin-builder/preview.js');

test('Examples holds only full pages, locking colorways and keeping Skin available', async () => {
  const pages = [];
  for (const file of globSync('src/**/examples/**/*.stories.js', {
    cwd: root,
  })) {
    const { default: meta, ...stories } = await import(resolve(root, file));
    if (file.startsWith('src/storybook/examples/')) {
      expect(meta.title).toMatch(/^Examples\//u);
    }
    for (const [name, story] of Object.entries(stories)) {
      const id = toId(meta.title, storyNameFromExport(name));
      const globals = { ...meta.globals, ...story.globals };
      expect(globals).not.toHaveProperty('skin');
      if (meta.title.startsWith('Examples/')) {
        expect(meta.parameters.hasPageMain).toBe(true);
        pages.push(id);
        expect(meta.globals).toEqual({
          colorway: defaultColorway,
          colorwayVariation: 'light',
        });
        expect(globals).toEqual(meta.globals);
      } else {
        expect(globals).not.toHaveProperty('colorway');
        expect(globals).not.toHaveProperty('colorwayVariation');
      }
    }
  }
  expect(pages).toHaveLength(7);
  expect(pages.sort()).toEqual([...fullPageStories].sort());
});

test('Teaser examples include both adjustable grids', async () => {
  const { Workshops, Resources } = await import(
    resolve(root, teaserExamplesFile)
  );
  for (const [story, columns, style, images] of [
    [Workshops, 3, 'card', 1],
    [Resources, 2, 'postcard', 0],
  ]) {
    expect(story.parameters.layout).toBe('fullscreen');
    expect(story.parameters.controls.include).toEqual(['width', 'columns']);
    const preview = document.createElement('div');
    preview.innerHTML = renderToStaticMarkup(
      story.render({ ...story.args }, { viewMode: 'story' }),
    );
    const grid = preview.querySelector('[data-grid-columns]');
    expect(grid.dataset.gridColumns).toBe(String(columns));
    expect(
      grid.querySelectorAll(`[data-teaser-style="${style}"]`),
    ).toHaveLength(columns);
    expect(grid.querySelectorAll('[data-teaser-media]')).toHaveLength(images);
  }
});

test('Home composes the Emulsify sections in their own colorways', async () => {
  const { default: meta } =
    await import('../../src/storybook/examples/home.stories.js');
  const preview = document.createElement('div');
  preview.innerHTML = renderToStaticMarkup(
    meta.render({}, { viewMode: 'story', globals: meta.globals }),
  );
  const selections = [...preview.querySelectorAll('[data-component-colorway]')];
  expect(selections.map((node) => node.dataset.componentColorway)).toEqual([
    defaultColorway + ' light',
    'sea-salt dark',
    'blue-plate dark',
    'cast-iron light',
    'sea-salt dark',
    'sea-salt light',
    'pilot-light dark',
    'sea-salt dark',
  ]);
  const [
    frame,
    hero,
    collaboration,
    clients,
    consistency,
    interview,
    closing,
    footer,
  ] = selections;
  expect(frame).toBe(preview.firstElementChild.firstElementChild);
  expect(
    frame.querySelector('header').closest('[data-component-colorway]'),
  ).toBe(frame);
  expect([...preview.querySelector('main').children]).toEqual(
    selections.slice(1, -1),
  );
  expect(preview.querySelectorAll('h1')).toHaveLength(1);
  expect(hero.id).toBe('section-home-introduction');
  expect(hero.querySelector('h1').textContent).toContain(
    'Build Beautiful Design Systems with Ease',
  );
  expect(hero.dataset.componentTexture).toBe('waves');
  expect(selections.filter((node) => node.dataset.componentGradient)).toEqual([
    hero,
    collaboration,
  ]);
  for (const group of [collaboration, consistency]) {
    expect(group.querySelectorAll('h2')).toHaveLength(1);
    expect(group.querySelectorAll('h3')).toHaveLength(3);
    expect(
      group.querySelector('.grid').closest('[data-component-colorway]'),
    ).toBe(group);
  }
  expect(clients.dataset.componentTexture).toBe('blueprint');
  const marks = [...clients.querySelectorAll('.sb-home-mark')];
  expect(marks).toHaveLength(6);
  expect(new Set(marks.map((mark) => mark.textContent.trim())).size).toBe(6);
  for (const mark of marks) {
    expect(mark.textContent.trim()).not.toBe('');
    expect(mark.querySelector('svg[aria-hidden=true] path[d]')).not.toBeNull();
  }
  expect(consistency.dataset.componentTexture).toBe('dot-grid');
  expect(interview.dataset.componentTexture).toBe('waves');
  expect(interview.querySelector('img').getAttribute('src')).toMatch(
    /^\.\/assets\/images\/example\/gallery\/.+\.webp$/,
  );
  // An iframe under a poster can still load a third-party player on scroll.
  expect(preview.querySelector('iframe, [src*="youtube"]')).toBeNull();
  expect(
    interview.querySelector(
      'a[href="https://www.youtube.com/watch?v=Yk_0fARuBas"][target="_blank"]',
    ),
  ).not.toBeNull();
  expect(
    interview.querySelector('a[href="https://www.talkingdrupal.com/340"]'),
  ).not.toBeNull();
  expect(closing.querySelector('a').href).toBe(
    'https://www.emulsify.info/docs',
  );
  expect(
    footer.querySelector('footer [data-component-texture="waves"]'),
  ).not.toBeNull();
});

test('News Post links to every article heading and preserves the article excerpts', async () => {
  const { default: meta } =
    await import('../../src/storybook/examples/pages/news-post.stories.js');
  const preview = document.createElement('div');
  preview.innerHTML = renderToStaticMarkup(
    meta.render({}, { viewMode: 'story', globals: meta.globals }),
  );
  expect(preview.querySelectorAll('h1')).toHaveLength(1);
  expect(preview.querySelector('time').dateTime).toBe('2026-10-13');
  const article = preview.querySelector('#news-article');
  const sections = [...article.querySelectorAll('h2')];
  const links = [...preview.querySelectorAll('#news-contents a')];
  expect(sections).toHaveLength(10);
  expect(new Set(sections.map((heading) => heading.id)).size).toBe(10);
  expect(links.map((link) => [link.hash, link.textContent.trim()])).toEqual(
    sections.map((heading) => ['#' + heading.id, heading.textContent.trim()]),
  );

  const text = (selector) =>
    [...article.querySelectorAll(selector)].map((node) =>
      node.textContent.trim(),
    );
  const region = article.querySelector('section#news-key-points');
  const label = region.querySelector('h3');
  expect(label.textContent.trim()).toBe('Key points');
  expect(label.id).toBe('news-key-points-heading');
  expect(region.getAttribute('aria-labelledby')).toBe(label.id);
  const points = text('#news-key-points h3 + ul > li');
  expect(points).toHaveLength(5);
  expect(text('.text strong')).toEqual(expect.arrayContaining(points));
  expect(points).toContain(
    article.querySelector('blockquote').textContent.trim(),
  );
  expect(article.querySelectorAll('thead th[scope="col"]')).toHaveLength(3);
  expect(article.querySelectorAll('tbody th[scope="row"]')).toHaveLength(7);
  const { sections: source, points: sourcePoints } = parseYaml(
    readFileSync(
      resolve(root, 'src/storybook/examples/pages/news-post.yml'),
      'utf8',
    ),
  );
  expect(points).toEqual(sourcePoints.map(({ content }) => content));
  const figures = source.flatMap(({ blocks }) =>
    blocks.filter((block) => block.figure),
  );
  expect(figures).toHaveLength(3);
  expect(text('figure:has(.sb-news-diagram) figcaption')).toEqual(
    figures.map(({ figure }) => figure),
  );
  expect(text('.sb-news-diagram li')).toEqual(
    figures.flatMap(({ steps }) => steps),
  );
  const snippets = source.flatMap(({ blocks }) =>
    blocks.filter((block) => block.code).map((block) => block.code),
  );
  const copies = [...article.querySelectorAll('.js-code__copy')];
  expect(copies).toHaveLength(9);
  expect(
    copies.map(
      (button) =>
        article.querySelector('#' + button.getAttribute('commandfor'))
          .textContent,
    ),
  ).toEqual(snippets);
});

test.each([
  ['cast-iron', 'light'],
  ['blue-plate', 'dark'],
])(
  'Skin Builder has a live preview in a %s %s Container',
  (colorway, colorwayVariation) => {
    const render = loadTemplate('@base/skin-builder/_preview.twig');
    const canvas = document.createElement('div');
    const preview = document.createElement('div');
    preview.dataset.skinBuilderPreview = '';
    preview.innerHTML = render({ colorway, colorwayVariation });
    canvas.append(preview);
    document.body.append(canvas);
    try {
      initSkinPreview(canvas);
      initSkinPreview(canvas);
      const specimen = preview.querySelector('[data-skin-builder-specimen]');
      expect(specimen.closest('.js-container').dataset.componentColorway).toBe(
        colorway + ' ' + colorwayVariation,
      );
      const ids = [...preview.querySelectorAll('[id]')].map(({ id }) => id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(specimen.querySelectorAll('.teaser')).toHaveLength(3);
      expect(specimen.querySelectorAll('.action-menu')).toHaveLength(3);
      const field = specimen.querySelector('#skin-preview-name');
      field.value = 'local edit';
      for (const part of ['page', 'components', 'forms']) {
        preview
          .querySelector('[data-skin-builder-jump="' + part + '"]')
          .click();
        expect(document.activeElement.id).toBe('skin-preview-' + part);
      }
      expect(field.value).toBe('local edit');
      const sort = specimen.querySelector('[data-skin-builder-sort]');
      sort.click();
      expect(sort.closest('th').getAttribute('aria-sort')).toBe('descending');
      expect(specimen.querySelector('tbody th').textContent.trim()).toBe(
        'Wildlife',
      );
      for (const [selector, event] of [
        ['a[href]', 'click'],
        ['form', 'submit'],
      ]) {
        expect(
          specimen
            .querySelector(selector)
            .dispatchEvent(
              new Event(event, { bubbles: true, cancelable: true }),
            ),
        ).toBe(false);
      }
    } finally {
      canvas.remove();
    }
  },
);

const storyFiles = [
  ...globSync('src/{components,layout}/**/*.stories.js', {
    cwd: root,
    exclude: ['**/examples/**'],
  }),
  teaserExamplesFile,
].sort();
const internalComponents = globSync('src/components/**/*.component.yml', {
  cwd: root,
})
  .filter(
    (file) =>
      parseYaml(readFileSync(resolve(root, file), 'utf8')).noUi === true,
  )
  .map((file) => dirname(file));

test('internal components have no Storybook stories', () => {
  expect(
    storyFiles.filter((file) => internalComponents.includes(dirname(file))),
  ).toEqual([]);
});

const typographyStories = [];
for (const file of storyFiles) {
  const { default: meta, ...stories } = await import(resolve(root, file));
  if (meta.title.startsWith('Components/Typography/')) {
    typographyStories.push([meta.title, file]);
  }
  const segment = meta.title.split('/').at(-1);
  const formInputs = file === formInputsFile;
  const teaserExamples = file === teaserExamplesFile;
  const name = meta.title.startsWith('Components/Navigation/')
    ? (navigationNames[segment] ?? segment)
    : teaserExamples
      ? 'Teaser'
      : segment;

  test(`${file} exports its expected stories`, () => {
    const names = Object.entries(stories).map(
      ([exportName, story]) => story.name ?? storyNameFromExport(exportName),
    );
    const expected = formInputs
      ? formInputStories
      : teaserExamples
        ? [
            ...Object.keys(teaserExampleTreatments),
            teaserBackgroundsName,
            ...teaserGridStories,
          ].sort()
        : file === kitchenSinkFile
          ? [segment, 'Kitchen sink on backgrounds']
          : file === containerFile
            ? ['Container', 'Gradients']
            : [twigIds.has(file) ? 'Twig' : segment];
    expect(names.sort()).toEqual(expected);
    if (formInputs) expect(meta.title).toBe('Components/Forms/Form Inputs');
    if (teaserExamples) expect(meta.title).toBe('Components/Teaser/Examples');
  });

  describe.each(Object.entries(stories))(
    `${file} (%s)`,
    (exportName, story) => {
      const storyName = storyNameFromExport(exportName);
      const teaserGrid =
        teaserExamples && teaserGridStories.includes(storyName);
      const args = { ...meta.args, ...story.args };
      const argTypes = { ...meta.argTypes, ...story.argTypes };

      test('keeps the public Storybook ID', () => {
        expect(toId(meta.title, storyName)).toBe(
          twigIds.get(file) ?? toId(meta.title, story.name ?? storyName),
        );
      });

      test('labels visible controls in Appearance, Content, Behavior order', () => {
        const controls = teaserGrid
          ? story.parameters.controls.include
          : Object.keys(args);
        expect(Object.keys(argTypes).sort()).toEqual([...controls].sort());
        const hidden =
          file === ctaFile ? ['hasIcon', 'activeElement', 'cta__tone'] : [];
        for (const key of hidden) {
          expect(argTypes[key]).toEqual({
            control: false,
            table: { disable: true },
          });
        }
        if (file === ctaFile) {
          expect(args.hasIcon).toBe(false);
          expect(args.activeElement).toBe(args.cta__element);
          expect(args.cta__tone).toBe('default');
          expect(argTypes.ctaStyle.options).toContain('disabled');
        }
        const visible = controls.filter((key) => !hidden.includes(key));
        const order = Object.keys(argTypes)
          .filter((key) => visible.includes(key))
          .map((key) => categories.indexOf(argTypes[key].table?.category));
        expect(order).not.toContain(-1);
        expect(order).toEqual(
          [...order].sort((first, second) => first - second),
        );
        // Storybook's Controls panel groups rows in the order it sees the args.
        const argsOrder = visible.map((key) =>
          categories.indexOf(argTypes[key].table?.category),
        );
        expect(argsOrder).toEqual(
          [...argsOrder].sort((first, second) => first - second),
        );

        for (const key of visible) {
          const definition = argTypes[key];
          expect(definition.table?.disable).not.toBe(true);
          expect(controlType(definition)).toEqual(expect.any(String));
          expect(isTitleCase(definition.name)).toBe(true);
          if (definition.if) expect(args).toHaveProperty(definition.if.arg);
          const value = args[key];
          expect(
            value === null ||
              ['string', 'number', 'boolean'].includes(typeof value),
          ).toBe(true);
        }

        expectNoColorwayControls(args, argTypes);
        if (argTypes.width)
          expect(argTypes.width.name).toBe(
            teaserGrid ? 'Teaser Grid Width' : name + ' Width',
          );
        if (teaserExamples && !teaserGrid)
          expect(Object.keys(argTypes)).toEqual([]);

        if (formInputs) {
          if (['Checkbox', 'Radio', 'Textfield'].includes(storyName)) {
            expect(argTypes.inputType.name).toBe('Input Type');
          } else {
            expect(argTypes).not.toHaveProperty('inputType');
          }
        }
      });

      const variants = [['defaults', args]];
      if (file === ctaFile) {
        variants.push([
          'danger button',
          { ...args, cta__element: 'button', cta__tone: 'danger' },
        ]);
      }
      for (const colorway of Object.keys(colorways)) {
        for (const colorwayVariation of ['light', 'dark']) {
          variants.push([
            colorway + ' ' + colorwayVariation,
            args,
            { colorway, colorwayVariation },
          ]);
        }
      }
      for (const [key, definition] of Object.entries(argTypes)) {
        const values =
          controlType(definition) === 'boolean'
            ? [true, false]
            : (definition.options ?? []);
        for (const value of values) {
          variants.push([
            key + ' = ' + value,
            variantArgs(args, argTypes, key, value),
          ]);
        }
      }
      test.each(variants)('renders %s', (_variant, values, globals = {}) => {
        const { colorway = defaultColorway, colorwayVariation = 'light' } =
          globals;
        const render = story?.render ?? meta.render;
        const markup = renderToStaticMarkup(
          render({ ...values }, { viewMode: 'story', globals }),
        );
        expect(markup).not.toContain(
          'An error occurred whilst rendering Twig story',
        );
        const preview = document.createElement('template');
        preview.innerHTML = markup;
        const selected = preview.content.querySelectorAll(
          '[data-component-colorway]',
        );
        expect(selected.length).toBeGreaterThan(0);
        for (const scope of selected)
          expect(scope.classList.contains('js-container')).toBe(true);
        if (file === ctaFile && values.cta__tone === 'danger') {
          expect(
            preview.content.querySelector('button.cta')?.dataset.ctaTone,
          ).toBe('danger');
        }
        if (meta.title === 'Components/Navigation/Language') {
          const link = preview.content.querySelector('a[hreflang]');
          const { searchParams } = new URL(
            link.getAttribute('href'),
            'https://example.test/',
          );
          expect(searchParams.get('globals')).toBe(
            `colorway:${colorway};colorwayVariation:${colorwayVariation}`,
          );
          expect(searchParams.get('args')).toBe(
            `language__display:${values.language__display};currentLanguage:${link.hreflang}`,
          );
        }
        if (file === containerFile && exportName === 'Gradients') {
          expect(Object.keys(argTypes)).toEqual([
            'container__show_texture',
            'container__texture',
          ]);
          expect(
            [...selected].map(({ dataset }) => [
              dataset.componentGradient,
              dataset.componentColorway,
              dataset.componentTexture,
            ]),
          ).toEqual(
            [undefined, 'option-1', 'option-2', 'option-3'].map((option) => [
              option,
              colorway + ' ' + (option ? 'dark' : colorwayVariation),
              values.container__show_texture
                ? values.container__texture
                : undefined,
            ]),
          );
        } else if (
          meta.title === 'Components/Tabs' &&
          values.background === 'gradient'
        ) {
          expect(
            [...selected].map((node) => node.dataset.componentColorway),
          ).toEqual([colorway + ' dark', colorway + ' ' + colorwayVariation]);
          expect(selected[0].dataset.componentGradient).toBe('option-1');
          expect(selected[1].querySelector('.js-tabs')).not.toBeNull();
        } else if (teaserExamples && story.name === teaserBackgroundsName) {
          expectTeaserBackgrounds(markup, { colorway, colorwayVariation });
        } else if (
          file === kitchenSinkFile &&
          story.name === 'Kitchen sink on backgrounds'
        ) {
          expect(
            [...selected].map((scope) => scope.dataset.componentColorway),
          ).toEqual([colorway + ' light', colorway + ' dark']);
        } else {
          expect(selected).toHaveLength(1);
          const { componentColorway, componentGradient } = selected[0].dataset;
          expect(componentColorway).toBe(
            colorway + ' ' + (componentGradient ? 'dark' : colorwayVariation),
          );
        }
        if (teaserGrid) {
          expect(selected[0].dataset.componentWidth).toBe(values.width);
          expect(markup).toContain(`data-grid-columns="${values.columns}"`);
        } else if (teaserExamples && story.name !== teaserBackgroundsName) {
          const treatment = teaserExampleTreatments[storyName];
          for (const [attribute, value] of Object.entries(treatment)) {
            expect(markup).toContain(`data-teaser-${attribute}="${value}"`);
          }
          expect(markup).toContain('<img ');
          expect(markup).toContain('data-component-width="narrow"');
        }
      });
    },
  );
}

test('Typography groups stories in the sidebar only', () => {
  expect(typographyStories).toEqual(
    ['Heading', 'List', 'Text'].map((name) => {
      const slug = name.toLowerCase();
      return [
        `Components/Typography/${name}`,
        `src/components/${slug}/${slug}.stories.js`,
      ];
    }),
  );
});
