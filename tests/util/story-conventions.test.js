/**
 * @file Verifies the controls and rendered variants of component and layout stories.
 */

import { globSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { load as parseYaml } from 'js-yaml';
import { storyNameFromExport, toId } from 'storybook/internal/csf';
import {
  mockStoryModules,
  renderToStaticMarkup,
} from '../helpers/storybook.js';
import { createTwigTestRenderer } from '../helpers/twig.js';

const root = resolve(import.meta.dirname, '../..');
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

function expectTeaserBackgrounds(markup, { theme, themeVariation }) {
  const preview = document.createElement('template');
  preview.innerHTML = markup;
  const bands = [...preview.content.querySelectorAll('section')];
  expect(
    bands.map(({ id, dataset }) => [
      id,
      dataset.componentTheme,
      dataset.componentTexture,
      dataset.componentGradient,
    ]),
  ).toEqual([
    [
      'section-teasers-plain',
      `${theme} ${themeVariation}`,
      undefined,
      undefined,
    ],
    [
      'section-teasers-texture',
      `${theme} ${themeVariation}`,
      'waves',
      undefined,
    ],
    ['section-teasers-gradient', `${theme} dark`, 'waves', 'true'],
    ['section-teasers-dark', `${theme} dark`, undefined, undefined],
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

const { templates } = createTwigTestRenderer();
mockStoryModules(templates);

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

for (const file of storyFiles) {
  const { default: meta, ...stories } = await import(resolve(root, file));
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
          ].sort()
        : file === kitchenSinkFile
          ? [segment, 'Kitchen sink on backgrounds']
          : [segment];
    expect(names.sort()).toEqual(expected);
    if (formInputs) expect(meta.title).toBe('Components/Forms/Form Inputs');
    if (teaserExamples) expect(meta.title).toBe('Components/Teaser/Examples');
  });

  describe.each(Object.entries(stories))(
    `${file} (%s)`,
    (exportName, story) => {
      const storyName = storyNameFromExport(exportName);
      const args = { ...meta.args, ...story.args };
      const argTypes = { ...meta.argTypes, ...story.argTypes };

      test('uses the displayed name in the Storybook ID', () => {
        expect(toId(meta.title, storyName)).toBe(
          toId(meta.title, story.name ?? storyName),
        );
      });

      test('labels visible controls in Appearance, Content, Behavior order', () => {
        expect(Object.keys(argTypes).sort()).toEqual(Object.keys(args).sort());
        const order = Object.values(argTypes).map(({ table }) =>
          categories.indexOf(table?.category),
        );
        expect(order).not.toContain(-1);
        expect(order).toEqual(
          [...order].sort((first, second) => first - second),
        );
        // Storybook's Controls panel groups rows in the order it sees the args.
        const argsOrder = Object.keys(args).map((key) =>
          categories.indexOf(argTypes[key].table?.category),
        );
        expect(argsOrder).toEqual(
          [...argsOrder].sort((first, second) => first - second),
        );

        for (const [key, definition] of Object.entries(argTypes)) {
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

        expect(argTypes.theme.name).toBe(name + ' Theme');
        expect(argTypes.themeVariation.name).toBe(name + ' Theme Variation');
        if (argTypes.width) expect(argTypes.width.name).toBe(name + ' Width');
        if (teaserExamples) {
          expect(Object.keys(argTypes).sort()).toEqual([
            'theme',
            'themeVariation',
          ]);
        }

        if (formInputs) {
          if (['Checkbox', 'Radio', 'Textfield'].includes(storyName)) {
            expect(argTypes.inputType.name).toBe('Input Type');
          } else {
            expect(argTypes).not.toHaveProperty('inputType');
          }
        }
      });

      const variants = [['defaults', args]];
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
      test.each(variants)('renders %s', (_variant, values) => {
        const render = story?.render ?? meta.render;
        const markup = renderToStaticMarkup(
          render({ ...values }, { viewMode: 'story' }),
        );
        expect(markup).not.toContain(
          'An error occurred whilst rendering Twig story',
        );
        if (teaserExamples && story.name === teaserBackgroundsName) {
          expectTeaserBackgrounds(markup, values);
        } else if (teaserExamples) {
          const treatment = teaserExampleTreatments[storyName];
          for (const [attribute, value] of Object.entries(treatment)) {
            expect(markup).toContain(`data-teaser-${attribute}="${value}"`);
          }
          expect(markup).toContain('<img ');
          expect(markup).toContain('data-component-width="narrow"');
          expect(markup).toContain(
            `data-component-theme="${values.theme} ${values.themeVariation}"`,
          );
        }
      });
    },
  );
}
