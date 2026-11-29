/**
 * @file Verifies Resource List rendering and supported inputs.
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

twig.extendFunction(
  'include',
  createTwigIncludeFunction(
    (path) => (props) => twig.twig({ ref: path }).render(props),
  ),
);
for (const layout of ['container', 'placeholder']) {
  const path = layout + '/' + layout + '.twig';
  loadTemplate('src/layout/' + path, '@layout/' + path);
}
loadTemplate(
  'src/components/heading/heading.twig',
  '@components/heading/heading.twig',
);
const template = loadTemplate(
  'src/components/resource-list/resource-list.twig',
);

function render(props) {
  document.body.innerHTML = template.render(props);
  return document.body.firstElementChild;
}

test('renders a named section with a native resource list, dates, and descriptive links', () => {
  const section = render({
    resource_list__heading: 'Reports & guides',
    resource_list__heading_level: 3,
    resource_list__id: 'community-reports',
    resource_list__items: [
      {
        title: 'Annual report',
        url: '/files/annual-report.pdf',
        type: 'Report',
        date: 'April 15, 2025',
        datetime: '2025-04-15',
        file_type: 'PDF',
        file_size: '2 MB',
      },
      { title: 'Handbook', url: '/handbook', file_size: '300 KB' },
    ],
  });

  expect(section.tagName).toBe('SECTION');
  expect(section.id).toBe('section-community-reports');
  const heading = section.querySelector('h3');
  expect(heading.textContent).toBe('Reports & guides');
  expect(section.getAttribute('aria-labelledby')).toBe(heading.id);

  const list = section.querySelector('ul');
  expect([...list.children].map((item) => item.tagName)).toEqual(['LI', 'LI']);
  const time = list.querySelector('time');
  expect(time.getAttribute('datetime')).toBe('2025-04-15');
  expect(time.textContent).toBe('April 15, 2025');
  const anchors = list.querySelectorAll('li > a');
  expect(anchors[0].textContent).toBe('Annual report (PDF, 2 MB)');
  expect(anchors[0].getAttribute('href')).toBe('/files/annual-report.pdf');
  expect(anchors[1].textContent).toBe('Handbook (300 KB)');
  expect(
    list.lastElementChild.querySelector('.resource-list__meta'),
  ).toBeNull();
});

test('omits empty headings and rows without a title or safe destination', () => {
  const section = render({
    resource_list__heading: ' ',
    resource_list__items: [
      { title: ' ', url: '/missing-title' },
      { title: 'Missing destination', url: ' ' },
      { title: 'Invalid destination', url: 'javascript:void(0)' },
      { title: 'Reading list', url: '/reading' },
    ],
  });

  expect(section.querySelector('h2, h3, h4, h5, h6')).toBeNull();
  expect(section.hasAttribute('aria-labelledby')).toBe(false);
  expect(section.querySelectorAll('ul > li')).toHaveLength(1);
  expect(section.querySelector('li > a').textContent).toBe('Reading list');
  expect(section.querySelector('.resource-list__meta')).toBeNull();
  expect(render({ resource_list__items: [] })).toBeNull();
});

test('uses time for machine-readable dates and keeps standalone date labels as text', () => {
  const section = render({
    resource_list__items: [
      { title: 'Newsletter', url: '/news', date: 'Spring 2025' },
      { title: 'Agenda', url: '/agenda', date: '2025-03-21' },
      { title: 'Minutes', url: '/minutes', datetime: '2025-05-08' },
    ],
  });

  const dates = [...section.querySelectorAll('time')];
  expect(dates.map((date) => date.dateTime)).toEqual([
    '2025-03-21',
    '2025-05-08',
  ]);
  expect(dates.map((date) => date.textContent)).toEqual([
    '2025-03-21',
    '2025-05-08',
  ]);
  expect(
    section.querySelector('li:first-child span.resource-list__date')
      .textContent,
  ).toBe('Spring 2025');
});

test('forwards shared controls and keeps caller attributes on the outer wrapper', () => {
  const section = render({
    resource_list__items: [{ title: 'Report', url: '/report' }],
    resource_list__width: 'wide',
    resource_list__theme: 'default',
    resource_list__theme__variation: 'dark',
    resource_list__bg_color: true,
    resource_list__spacing: 'half',
    resource_list__id: 'reports',
    resource_list__container__modifiers: ['preview'],
    resource_list__attributes: {
      id: 'cms-resources',
      class: 'contextual-region',
      'data-example': 'value',
    },
    resource_list__blockname: 'library',
    resource_list__modifiers: ['related'],
    resource_list__additional_classes: ['secondary'],
  });

  expect(section.id).toBe('cms-resources');
  expect(section.matches('.contextual-region.container--preview')).toBe(true);
  expect(section.dataset).toMatchObject({
    componentWidth: 'wide',
    componentTheme: 'default dark',
    componentBg: 'true',
    componentSpacing: 'half',
    example: 'value',
  });
  expect(
    section.querySelector('.library__resource-list--related.secondary'),
  ).not.toBeNull();
});
