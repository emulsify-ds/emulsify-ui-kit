/** @file Checks Byline credits, links, translation and rendered fields. */
import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:byline');
const authors = [
  { name: 'Ada', url: '/ada', image: { src: '/ada.jpg' } },
  { name: 'Jo' },
  { name: 'Lin', image: { src: '/lin.jpg' } },
];
const date = { datetime: '2026-10-13', label: '13 October 2026' };
function render(props) {
  document.body.innerHTML = template.render(props);
  return document.body.firstElementChild;
}

function text(element) {
  return element.textContent.trim().replace(/\s+/gu, ' ');
}

test('credits the authors once, with decorative images and a linked publication date', () => {
  const root = render({
    byline__authors: authors,
    byline__date: { ...date, url: '#post' },
    byline__details: ['8 min read', 'Feature'],
    byline__size: 'small',
    byline__attributes: { id: 'by', class: 'contextual-region' },
  });
  expect(root.id).toBe('by');
  expect(root.classList.contains('contextual-region')).toBe(true);
  expect(root.dataset.bylineSize).toBe('small');
  expect(text(root.querySelector('.byline__authors'))).toBe(
    'By Ada, Jo and Lin',
  );
  expect(
    root.querySelectorAll('[aria-hidden="true"] img[alt=""]'),
  ).toHaveLength(2);
  expect(root.querySelector('a img')).toBeNull();
  expect(root.querySelector('a[href="/ada"]').textContent).toBe('Ada');
  expect(root.querySelector('a[href="#post"] time').dateTime).toBe(
    date.datetime,
  );
  expect(
    root.querySelectorAll('.byline__dot[aria-hidden="true"]'),
  ).toHaveLength(2);
});

test('translates a three-author credit and its update with labels alone', () => {
  const props = {
    byline__authors: authors,
    byline__by_label: 'Von',
    byline__and_label: 'und',
    byline__updated: { ...date, label: '13.10.2026' },
    byline__updated_label: 'Aktualisiert',
  };
  expect(text(render(props))).toBe(
    'Von Ada, Jo und Lin Aktualisiert 13.10.2026',
  );
  expect(text(render({ ...props, byline__separator_label: ' /' }))).toContain(
    'Ada / Jo und Lin',
  );
});

test('renders names and dates independently and omits stray wrappers', () => {
  const names = render({ byline__authors: [{ name: 'A' }, { name: 'B' }] });
  expect(text(names)).toBe('By A and B');
  expect(names.querySelector('.byline__pictures, .byline__meta')).toBeNull();
  const published = render({ byline__date: date });
  expect(text(published)).toBe(date.label);
  expect(published.querySelector('a, .byline__authors')).toBeNull();
  expect(render({})).toBeNull();
  expect(
    render({
      byline__authors: [],
      byline__date_content: ' ',
      byline__updated: date,
      byline__details: ['3 min read'],
      byline__pictures_content: '<img alt="">',
    }),
  ).toBeNull();
});

test('keeps trusted rendered slots in place of their data', () => {
  const root = render({
    byline__authors: authors,
    byline__date: date,
    byline__pictures_content: '<article><img alt="" src="/cms.png"></article>',
    byline__authors_content: '<a href="/user/7">Cam</a>',
    byline__date_content: '<time datetime="2026-12-31">Yesterday</time>',
  });
  expect(text(root)).toBe('By Cam Yesterday');
  expect(root.querySelectorAll('img')).toHaveLength(1);
  expect(root.querySelector('article img').getAttribute('src')).toBe(
    '/cms.png',
  );
  expect(root.querySelector('a[href="/user/7"]')).not.toBeNull();
  expect(root.querySelector('time').dateTime).toBe('2026-12-31');
});

test('escapes plain text and drops unsafe destinations', () => {
  const root = render({
    byline__authors: [
      {
        name: '<b>Ada</b>',
        url: 'javascript:bad()',
        image: { src: 'javascript:bad()' },
      },
    ],
    byline__date: {
      ...date,
      label: '<b>Friday</b>',
      url: 'data:text/html,bad',
    },
    byline__details: ['<b>News</b>'],
    byline__by_label: '<b>By</b>',
  });
  expect(root.querySelector('b, a, img, .byline__pictures')).toBeNull();
  expect(text(root)).toBe('<b>By</b> <b>Ada</b> <b>Friday</b> <b>News</b>');
});
