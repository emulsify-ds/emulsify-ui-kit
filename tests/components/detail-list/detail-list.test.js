/**
 * @file Verifies Detail List rendering and supported inputs.
 */

import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { URL } from 'node:url';

import { registerTwigExtensions } from '@emulsify/core/extensions/twig';
import { createTwigIncludeFunction } from '@emulsify/core/storybook/twig/include-function';

const require = createRequire(import.meta.url);
const requireCore = createRequire(
  require.resolve('@emulsify/core/package.json'),
);
const twig = registerTwigExtensions(requireCore('twig').factory());
const root = new URL('../../../', import.meta.url);
const loadTemplate = (path, id) =>
  twig.twig({
    id,
    data: readFileSync(new URL(path, root), 'utf8'),
    allowInlineIncludes: true,
    rethrow: true,
  });

twig.extendFunction('source', (path) =>
  readFileSync(new URL(path.replace(/^@assets\//, 'assets/'), root), 'utf8'),
);
twig.extendFunction(
  'include',
  createTwigIncludeFunction(
    (path) => (props) => twig.twig({ ref: path }).render(props),
  ),
);
for (const path of [
  'container/container.twig',
  'placeholder/placeholder.twig',
]) {
  loadTemplate('src/layout/' + path, '@layout/' + path);
}
for (const path of ['detail-list/_detail-list.twig', 'icon/icon.twig']) {
  loadTemplate('src/components/' + path, '@components/' + path);
}
const template = loadTemplate('src/components/detail-list/detail-list.twig');

function renderDetailList(props) {
  document.body.innerHTML = template.render(props);
  return document.body.firstElementChild;
}

test('pairs each term with its own definitions and hides the decorative icon', () => {
  const section = renderDetailList({
    detail_list__items: [
      {
        icon: 'circle-info',
        label: 'Location',
        values: [
          { content: 'Community Learning Center', url: '/venues/center' },
          '14 Orchard Lane',
        ],
      },
      { label: 'Cost', values: [0] },
      { label: 'No value', values: ['  '] },
      { values: ['No label'] },
    ],
  });

  const list = section.querySelector('dl');
  expect(list.children).toHaveLength(2);
  expect(
    [...list.children[0].children].map((element) => element.tagName),
  ).toEqual(['DT', 'DD', 'DD']);
  expect(list.querySelector('dt').textContent.trim()).toBe('Location');
  const icon = list.querySelector('dt svg');
  expect(icon.getAttribute('aria-hidden')).toBe('true');
  expect(icon.getAttribute('focusable')).toBe('false');
  const link = list.querySelector('dd a');
  expect(link.textContent).toBe('Community Learning Center');
  expect(link.getAttribute('href')).toBe('/venues/center');
  expect(list.querySelector('dd + dd').textContent).toBe('14 Orchard Lane');
  expect(list.lastElementChild.querySelector('dd').textContent).toBe('0');
});

test('forwards the section options and keeps caller attributes on the container', () => {
  const section = renderDetailList({
    detail_list__id: 'workshop-details',
    detail_list__width: 'wide',
    detail_list__theme: 'default',
    detail_list__theme__variation: 'dark',
    detail_list__bg_color: true,
    detail_list__spacing: 'three',
    detail_list__container__modifiers: ['quiet'],
    detail_list__base_class: 'facts',
    detail_list__blockname: 'workshop',
    detail_list__modifiers: ['summary'],
    detail_list__additional_classes: ['detail-accent'],
    detail_list__attributes: {
      class: 'contextual-region',
      'data-example': 'workshop',
    },
    detail_list__items: [{ label: 'Cost', values: ['Free'] }],
  });

  expect(section.tagName).toBe('SECTION');
  expect(section.id).toBe('section-workshop-details');
  expect(section.matches('.container--quiet.contextual-region')).toBe(true);
  expect(section.dataset).toMatchObject({
    componentWidth: 'wide',
    componentTheme: 'default dark',
    componentBg: 'true',
    componentSpacing: 'three',
    example: 'workshop',
  });
  const list = section.querySelector(
    '.workshop__facts--summary.detail-accent > dl.facts__list',
  );
  expect(list.querySelector('dt.facts__label').textContent.trim()).toBe('Cost');
  expect(section.querySelectorAll('.contextual-region')).toHaveLength(0);
});

test('places the suffix after the list inside the container', () => {
  const section = renderDetailList({
    detail_list__items: [{ label: 'Cost', values: ['Free'] }],
    detail_list__suffix_content: 'Registration closes Thursday.',
  });

  const list = section.querySelector('dl');
  expect(list.nextElementSibling.textContent.trim()).toBe(
    'Registration closes Thursday.',
  );
  expect(list.nextElementSibling.closest('section')).toBe(section);
});

test('omits the list when no item has both a label and a value', () => {
  const section = renderDetailList({
    detail_list__items: [{ label: 'Cost', values: [] }],
  });

  expect(section.querySelector('dl')).toBeNull();
});
