/**
 * @file Verifies Aside rendering and supported inputs.
 */

import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { URL } from 'node:url';

import { registerTwigExtensions } from '@emulsify/core/extensions/twig';
import { createTwigIncludeFunction } from '@emulsify/core/storybook/twig/include-function';

const root = new URL('../../../', import.meta.url);
const require = createRequire(import.meta.url);
const requireCore = createRequire(
  require.resolve('@emulsify/core/package.json'),
);
const twig = registerTwigExtensions(requireCore('twig').factory());
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const parse = (path, id) =>
  twig.twig({
    id,
    data: read(path),
    allowInlineIncludes: true,
    rethrow: true,
  });

twig.extendFunction('source', (path) =>
  read(path.replace(/^@assets\//, 'assets/')),
);
const components = Object.fromEntries(
  ['aside/aside', 'cta/cta', 'detail-list/_detail-list', 'icon/icon'].map(
    (path) => {
      const id = `@components/${path}.twig`;
      const template = parse(`src/components/${path}.twig`, id);
      return [id, template];
    },
  ),
);
twig.extendFunction(
  'include',
  createTwigIncludeFunction((path) => {
    const template = components[path];
    return template && ((props) => template.render(props));
  }),
);

const template = components['@components/aside/aside.twig'];
const ctas = [
  { content: 'Book a visit', url: '/book' },
  { content: 'Find the entrance', url: '/directions' },
  { content: 'Contact us', url: '/contact' },
];

function renderAside(props = {}) {
  document.body.innerHTML = template.render(props);
  return document.body.firstElementChild;
}

test('renders a named landmark, a compact description list, and caller attributes', () => {
  const aside = renderAside({
    aside__label: 'Visit details',
    aside__items: [
      {
        label: 'Entrance',
        values: [
          'West entrance',
          0,
          { content: 'Access directions', url: '/accessibility' },
        ],
      },
    ],
    aside__base_class: 'visit-panel',
    aside__attributes: {
      id: 'visit',
      class: 'contextual-region',
      'data-cms-region': 'provided',
    },
  });

  expect(aside.tagName).toBe('ASIDE');
  expect(aside.getAttribute('aria-label')).toBe('Visit details');
  expect(aside.matches('#visit.visit-panel.contextual-region')).toBe(true);
  expect(aside.dataset.cmsRegion).toBe('provided');
  expect(aside.querySelector('.container')).toBeNull();
  const list = aside.querySelector('dl');
  expect(
    Array.from(list.querySelectorAll('dt, dd'), (item) => [
      item.tagName,
      item.textContent.trim(),
    ]),
  ).toEqual([
    ['DT', 'Entrance'],
    ['DD', 'West entrance'],
    ['DD', '0'],
    ['DD', 'Access directions'],
  ]);
  expect(list.querySelector('a').getAttribute('href')).toBe('/accessibility');
});

test('provides a landmark name and honors caller labelling', () => {
  expect(renderAside().getAttribute('aria-label')).toBe('Related information');

  const labelled = renderAside({
    aside__attributes: { 'aria-labelledby': 'visit-title' },
  });
  expect(labelled.getAttribute('aria-labelledby')).toBe('visit-title');
  expect(labelled.hasAttribute('aria-label')).toBe(false);

  const named = renderAside({
    aside__attributes: { 'aria-label': 'Workshop details' },
  });
  expect(named.getAttribute('aria-label')).toBe('Workshop details');
});

test('supports a div without a complementary landmark', () => {
  const generic = renderAside({ aside__element: 'div' });
  expect(generic.tagName).toBe('DIV');
  expect(generic.hasAttribute('aria-label')).toBe(false);
  expect(generic.hasAttribute('role')).toBe(false);

  const group = renderAside({
    aside__element: 'div',
    aside__label: 'Related details',
  });
  expect(group.getAttribute('aria-label')).toBe('Related details');
  expect(group.getAttribute('role')).toBe('group');
});

test.each([
  ['bottom', ['details', 'actions']],
  ['top', ['actions', 'details']],
  ['split', ['actions', 'details', 'actions']],
  [null, ['details', 'actions']],
])(
  'renders up to two actions in reading order for %s',
  (placement, expected) => {
    const aside = renderAside({
      aside__ctas_placement: placement,
      aside__ctas: ctas,
      aside__items: [{ label: 'Admission', values: ['Free'] }],
    });

    expect(
      Array.from(aside.children, (child) =>
        child.tagName === 'DL' ? 'details' : 'actions',
      ),
    ).toEqual(expected);
    expect(
      Array.from(aside.querySelectorAll('a'), (link) => [
        link.getAttribute('href'),
        link.dataset.ctaVariant,
      ]),
    ).toEqual([
      ['/book', 'primary'],
      ['/directions', 'secondary'],
    ]);
  },
);

test('replaces the list slot and leaves both actions outside it', () => {
  const composed = twig.twig({
    allowInlineIncludes: true,
    rethrow: true,
    data: `
      {% embed '@components/aside/aside.twig' with {
        aside__items: [{ label: 'Admission', values: ['Free'] }],
        aside__ctas_placement: 'split',
        aside__ctas: actions,
      } only %}
        {% block aside__list_content %}<p>Contact our team for details.</p>{% endblock %}
      {% endembed %}
    `,
  });
  document.body.innerHTML = composed.render({ actions: ctas });
  const aside = document.body.firstElementChild;

  expect(aside.querySelector('dl')).toBeNull();
  expect(Array.from(aside.children, (element) => element.tagName)).toEqual([
    'DIV',
    'P',
    'DIV',
  ]);
  expect(aside.querySelector('p').textContent).toBe(
    'Contact our team for details.',
  );
  expect(aside.querySelectorAll('a')).toHaveLength(2);
});

test('places a single split action above the list', () => {
  const aside = renderAside({
    aside__ctas_placement: 'split',
    aside__ctas: [ctas[0]],
    aside__items: [{ label: 'Admission', values: ['Free'] }],
  });

  expect(aside.firstElementChild.querySelector('a').getAttribute('href')).toBe(
    '/book',
  );
  expect(aside.lastElementChild.tagName).toBe('DL');
});
