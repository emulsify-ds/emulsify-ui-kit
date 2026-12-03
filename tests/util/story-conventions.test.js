/**
 * @file Verifies the controls and rendered variants of component and layout stories.
 */

import { globSync } from 'node:fs';
import { resolve } from 'node:path';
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
  Base: 'Base Menu',
  Main: 'Main Menu',
  Social: 'Social Navigation',
};
const pending = new Set([
  'src/components/accordion/accordion.stories.js',
  'src/components/announcement/announcement.stories.js',
  'src/components/aside/aside.stories.js',
  'src/components/audio-player/audio-player.stories.js',
  'src/components/callout/callout.stories.js',
  'src/components/code/code.stories.js',
  'src/components/cta/cta.stories.js',
  'src/components/detail-list/detail-list.stories.js',
  'src/components/embed/embed.stories.js',
  'src/components/forms/forms.stories.js',
  'src/components/header/header.stories.js',
  'src/components/heading/heading.stories.js',
  'src/components/hero/hero.stories.js',
  'src/components/icon/icon.stories.js',
  'src/components/image/image.stories.js',
  'src/components/link-group/link-group.stories.js',
  'src/components/list/list.stories.js',
  'src/components/logo/logo.stories.js',
  'src/components/media-box/media-box.stories.js',
  'src/components/navigation/base/base.stories.js',
  'src/components/navigation/breadcrumbs/breadcrumbs.stories.js',
  'src/components/navigation/main/main.stories.js',
  'src/components/navigation/pager/pager.stories.js',
  'src/components/navigation/social/social.stories.js',
  'src/components/offcanvas/offcanvas.stories.js',
  'src/components/page-title/page-title.stories.js',
  'src/components/pull-quote/pull-quote.stories.js',
  'src/components/resource-list/resource-list.stories.js',
  'src/components/search/search.stories.js',
  'src/components/stats-group/stats-group.stories.js',
  'src/components/status/status.stories.js',
  'src/components/table/table.stories.js',
  'src/components/tabs/tabs.stories.js',
  'src/components/tags/tags.stories.js',
  'src/components/teaser/teaser.stories.js',
  'src/components/text-with-media/text-with-media.stories.js',
  'src/components/text/text.stories.js',
  'src/components/video/video.stories.js',
  'src/layout/grid/grid.stories.js',
  'src/layout/placeholder/placeholder.stories.js',
]);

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

const storyFiles = globSync('src/{components,layout}/**/*.stories.js', {
  cwd: root,
  exclude: ['**/examples/**'],
}).sort();

for (const file of storyFiles.filter((path) => !pending.has(path))) {
  const { default: meta, ...stories } = await import(resolve(root, file));
  const segment = meta.title.split('/').at(-1);
  const name = meta.title.startsWith('Components/Navigation/')
    ? (navigationNames[segment] ?? segment)
    : segment;
  const [exportName, story] = Object.entries(stories)[0] ?? [];
  const args = { ...meta.args, ...story?.args };
  const argTypes = { ...meta.argTypes, ...story?.argTypes };

  describe(file, () => {
    test('exports one story named after its title segment', () => {
      expect(Object.keys(stories)).toHaveLength(1);
      expect(story.name ?? storyNameFromExport(exportName)).toBe(segment);
      expect(toId(meta.title, storyNameFromExport(exportName))).toBe(
        toId(meta.title, segment),
      );
    });

    test('labels visible controls in Appearance, Content, Behavior order', () => {
      expect(Object.keys(argTypes).sort()).toEqual(Object.keys(args).sort());
      const order = Object.values(argTypes).map(({ table }) =>
        categories.indexOf(table?.category),
      );
      expect(order).not.toContain(-1);
      expect(order).toEqual([...order].sort((first, second) => first - second));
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
    });
  });
}
