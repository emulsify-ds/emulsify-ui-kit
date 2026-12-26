/**
 * @file Checks that the section controls reach their own Container.
 */

import {
  mockStoryModules,
  renderToStaticMarkup,
} from '../helpers/storybook.js';
import { createTwigTestRenderer } from '../helpers/twig.js';

mockStoryModules(createTwigTestRenderer().templates);

const choices = ['none', 'option-1', 'option-2', 'option-3'];

test.each([
  'hero',
  'page-title',
  'callout',
  'stats-group',
  'pull-quote',
  'text-with-media',
])('%s forwards each gradient to a single colorway scope', async (name) => {
  const { default: meta } = await import(
    `../../src/components/${name}/${name}.stories.js`
  );
  const { default: schema } = await import(
    `../../src/components/${name}/${name}.component.yml`
  );
  const prop = name.replaceAll('-', '_') + '__gradient';
  expect(schema.props.properties[prop]).toMatchObject({
    type: ['string', 'null'],
    enum: [...choices, null],
    default: 'none',
  });
  expect(meta.args[prop]).toBe('none');
  expect(meta.argTypes[prop].options).toEqual(choices);

  const globals = { colorway: 'sea-salt', colorwayVariation: 'light' };
  for (const choice of choices) {
    const args = { ...meta.args, [prop]: choice };
    const preview = document.createElement('template');
    preview.innerHTML = renderToStaticMarkup(
      meta.render(args, { viewMode: 'story', globals }),
    );
    const scopes = preview.content.querySelectorAll(
      '[data-component-colorway]',
    );
    expect(scopes).toHaveLength(1);
    const { componentColorway, componentGradient } = scopes[0].dataset;
    expect(componentGradient).toBe(choice === 'none' ? undefined : choice);
    expect(componentColorway).toBe(
      choice === 'none' ? 'sea-salt light' : 'sea-salt dark',
    );
  }
});
