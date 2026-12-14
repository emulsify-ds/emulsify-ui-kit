/**
 * @file Verifies Page Title rendering and supported inputs.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:page-title');

function render(props = {}) {
  document.body.innerHTML = template.render({
    page_title__heading: 'Film collection',
    ...props,
  });
  return document.body.firstElementChild;
}

test('renders the page heading as the only h1 and omits empty regions', () => {
  const container = render({
    page_title__heading: 'History of <b>film</b>',
    page_title__overline: 'Collections',
    page_title__subheading: 'Film through the decades.',
    page_title__description_content: ' ',
    page_title__media_content: null,
  });

  expect(container.querySelectorAll('h1')).toHaveLength(1);
  expect(container.querySelector('h1').textContent).toBe(
    'History of <b>film</b>',
  );
  expect(container.querySelector('h1 b')).toBeNull();
  expect(
    container.querySelector('p.page-title__overline').textContent.trim(),
  ).toBe('Collections');
  expect(
    container.querySelector(
      '.page-title__breadcrumbs, .page-title__description, .page-title__media, .page-title__actions',
    ),
  ).toBeNull();
});

test('supports breadcrumbs and media slots with the shared Container controls', () => {
  const container = render({
    page_title__breadcrumbs_content:
      '<nav aria-label="Breadcrumb"><ol><li aria-current="page">Film collection</li></ol></nav>',
    page_title__description_content: '<p>Browse by decade.</p>',
    page_title__media_content:
      '<img src="/camera.png" alt="A camera on a tripod">',
    page_title__media_alignment: 'left',
    page_title__layout: 'inline',
    page_title__width: 'narrow',
    page_title__alignment: 'right',
    page_title__colorway: 'cast-iron',
    page_title__colorway__variation: 'dark',
    page_title__show_background: true,
    page_title__spacing: 'half',
    page_title__id: 'film',
    page_title__container__modifiers: ['collection'],
    page_title__blockname: 'library',
    page_title__additional_classes: ['feature'],
    page_title__attributes: { class: 'custom', 'data-source': 'collection' },
  });

  expect(container.id).toBe('section-film');
  expect(container.classList.contains('container--collection')).toBe(true);
  expect(container.dataset).toMatchObject({
    componentWidth: 'narrow',
    componentAlignment: 'right',
    componentColorway: 'cast-iron dark',
    componentBg: 'true',
    componentSpacing: 'half',
  });
  const title = container.querySelector('.library__page-title.page-title');
  expect(container.classList.contains('custom')).toBe(true);
  expect(container.dataset.source).toBe('collection');
  expect(title.matches('.feature:not(.custom)')).toBe(true);
  expect(title.hasAttribute('data-source')).toBe(false);
  expect(title.dataset).toMatchObject({
    pageTitleLayout: 'inline',
    mediaAlignment: 'left',
  });
  expect(
    title.firstElementChild.querySelector('nav').getAttribute('aria-label'),
  ).toBe('Breadcrumb');
  expect(title.querySelector('.page-title__description p').textContent).toBe(
    'Browse by decade.',
  );
  expect(title.querySelector('.page-title__media img').alt).toBe(
    'A camera on a tripod',
  );
});

test('renders up to two CTA links and a separately linked overline', () => {
  const container = render({
    page_title__overline: 'Collections',
    page_title__overline__url: '/collections',
    page_title__ctas: [
      {
        content: 'Browse titles',
        url: '/titles',
        icon: 'arrow-right',
        icon_position: 'left',
      },
      { content: 'Plan a visit', url: '/visit' },
      { content: 'More', url: '/more' },
    ],
  });

  const overline = container.querySelector('.page-title__overline a');
  expect(overline.getAttribute('href')).toBe('/collections');
  expect(overline.dataset.ctaVariant).toBe('link');
  const actions = container.querySelectorAll('.page-title__actions > a');
  expect([...actions].map((link) => link.getAttribute('href'))).toEqual([
    '/titles',
    '/visit',
  ]);
  expect([...actions].map((link) => link.dataset.ctaVariant)).toEqual([
    'primary',
    'secondary',
  ]);
  expect(actions[0].firstElementChild.matches('svg[aria-hidden="true"]')).toBe(
    true,
  );
});
