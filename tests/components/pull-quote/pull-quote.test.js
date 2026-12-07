/**
 * @file Verifies Pull Quote's section, attribution, and image markup.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:pull-quote');
const imageSrc = 'assets/images/example/watch-Image.png';

function renderPullQuote(props = {}) {
  document.body.innerHTML = template.render({
    pull_quote__quote: 'Leave enough room for an idea to grow.',
    ...props,
  });
  return document.body.firstElementChild;
}

test('places section attributes outside the namespaced figure', () => {
  const section = renderPullQuote({
    pull_quote__id: 'workshop',
    pull_quote__blockname: 'report',
    pull_quote__modifiers: ['featured'],
    pull_quote__additional_classes: ['callout-quote'],
    pull_quote__container__modifiers: ['editorial'],
    pull_quote__attributes: {
      class: 'contextual-region',
      'data-cms-region': 'quotation',
      'aria-hidden': 'true',
    },
    pull_quote__theme: 'sea-salt',
    pull_quote__theme__variation: 'dark',
    pull_quote__show_background: true,
  });

  expect(section.tagName).toBe('SECTION');
  expect(section.id).toBe('section-workshop');
  expect(section.matches('.container--pull-quote.container--editorial')).toBe(
    true,
  );
  expect(section.classList).toContain('contextual-region');
  expect(section.getAttribute('aria-hidden')).toBe('true');
  expect(section.dataset).toMatchObject({
    cmsRegion: 'quotation',
    componentWidth: 'content',
    componentSpacing: 'one',
    componentTheme: 'sea-salt dark',
    componentBg: 'true',
  });
  expect(section.matches('.pull-quote, .callout-quote')).toBe(false);
  const figure = section.querySelector('.container__inner > figure');
  expect(
    figure.matches(
      '.report__pull-quote.report__pull-quote--featured.pull-quote.callout-quote',
    ),
  ).toBe(true);
  expect(figure.hasAttribute('data-cms-region')).toBe(false);
  expect(figure.hasAttribute('aria-hidden')).toBe(false);
});

test('omits the background and theme attributes by default', () => {
  const section = renderPullQuote();
  expect(section.dataset.componentTheme).toBeUndefined();
  expect(section.dataset.componentBg).toBeUndefined();
});

test('presents the quote then the name and subtitle in a caption', () => {
  const figure = renderPullQuote({
    pull_quote__name: 'Dana Whitfield',
    pull_quote__subtitle: 'Workshop facilitator',
    pull_quote__style: 'bar',
  }).querySelector('figure');

  expect(figure.dataset.pullQuoteStyle).toBe('bar');
  expect([...figure.children].map((child) => child.tagName)).toEqual([
    'BLOCKQUOTE',
    'FIGCAPTION',
  ]);
  expect(figure.querySelector('figcaption .pull-quote__name').textContent).toBe(
    'Dana Whitfield',
  );
  expect(
    figure.querySelector('figcaption .pull-quote__subtitle').textContent,
  ).toBe('Workshop facilitator');
  expect(figure.querySelector('cite')).toBeNull();
});

test('omits the caption and avatar when there is no attribution', () => {
  const figure = renderPullQuote({
    pull_quote__name: ' ',
    pull_quote__image__src: imageSrc,
  }).querySelector('figure');

  expect(figure.querySelector('figcaption, img')).toBeNull();
  expect(figure.dataset.pullQuoteImage).toBeUndefined();
});

test.each([
  [
    'https://example.com/workshop?day=1&room=2',
    'https://example.com/workshop?day=1&room=2',
  ],
  ['/workshop-notes', '/workshop-notes'],
  ['javascript:alert(1)', null],
  ['mailto:speaker@example.com', null],
])('writes approved source URLs as cite for %s', (source, expected) => {
  const section = renderPullQuote({ pull_quote__source_url: source });

  expect(section.querySelector('blockquote').getAttribute('cite')).toBe(
    expected,
  );
});

test('falls back to a quote mark and an avatar for unknown options', () => {
  const figure = renderPullQuote({
    pull_quote__name: 'Dana Whitfield',
    pull_quote__style: 'unknown',
    pull_quote__image_layout: 'unknown',
    pull_quote__image__src: imageSrc,
  }).querySelector('figure');

  expect(figure.dataset.pullQuoteStyle).toBe('quote-mark');
  expect(figure.dataset.pullQuoteImage).toBe('avatar');
  const image = figure.querySelector('figcaption .pull-quote__image img');
  expect(image.getAttribute('alt')).toBe('');
  expect(image.getAttribute('src')).toBe(imageSrc);
});

test('places a portrait before the quote, including without a caption', () => {
  const figure = renderPullQuote({
    pull_quote__image_layout: 'portrait',
    pull_quote__image__src: imageSrc,
    pull_quote__image__alt: 'Dana in the workshop',
  }).querySelector('figure');

  expect(figure.dataset.pullQuoteImage).toBe('portrait');
  expect(figure.firstElementChild.matches('.pull-quote__image')).toBe(true);
  expect(figure.firstElementChild.nextElementSibling.tagName).toBe(
    'BLOCKQUOTE',
  );
  expect(figure.querySelector('img').getAttribute('alt')).toBe(
    'Dana in the workshop',
  );
  expect(figure.querySelector('figcaption')).toBeNull();
});

test.each([
  ['avatar', 'auto, 3.5rem'],
  ['portrait', 'auto, min(92vw, 18rem)'],
])('defaults the responsive sizes for the %s layout', (layout, sizes) => {
  const image = renderPullQuote({
    pull_quote__name: 'Dana Whitfield',
    pull_quote__image_layout: layout,
    pull_quote__image__src: imageSrc,
    pull_quote__image__srcset: imageSrc + ' 300w',
  }).querySelector('img');

  expect(image.getAttribute('sizes')).toBe(sizes);
});

test('uses the slots and retains the avatar beside custom attribution', () => {
  const figure = renderPullQuote({
    pull_quote__quote_content: '<p>Rendered quotation</p>',
    pull_quote__name: 'Fallback name',
    pull_quote__subtitle: 'Fallback subtitle',
    pull_quote__attribution_content: '<cite>Rendered work title</cite>',
    pull_quote__image__src: imageSrc,
    pull_quote__image_content:
      '<picture><img src="/portrait.webp" alt=""></picture>',
  }).querySelector('figure');

  expect(figure.querySelector('blockquote p').textContent).toBe(
    'Rendered quotation',
  );
  const caption = figure.querySelector('figcaption');
  expect(caption.querySelector('cite').textContent).toBe('Rendered work title');
  expect(
    caption.querySelector('.pull-quote__name, .pull-quote__subtitle'),
  ).toBeNull();
  expect(
    caption.querySelector('.pull-quote__image picture img').getAttribute('src'),
  ).toBe('/portrait.webp');
  expect(caption.querySelectorAll('img')).toHaveLength(1);
});
