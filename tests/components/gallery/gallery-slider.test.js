/**
 * @file Verifies server-rendered Gallery slides and their progressive controls.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const slider = loadTemplate('@components/gallery/_gallery-slider.twig');

const photos = [
  {
    image__src: '/mountain.webp',
    image__alt: 'Mountain peak',
    image__caption: 'Above the clouds',
    image__credit: 'Archive',
  },
  { image__src: '/river.webp', image__alt: 'River bend' },
  { image__src: '/forest.webp', image__alt: 'Evergreen forest' },
];

function renderSlider(overrides = {}) {
  document.body.innerHTML = slider.render({
    gallery__base_class: 'gallery',
    gallery_track_id: 'gallery-landscapes-track',
    gallery__width: 'wide',
    gallery__items: photos,
    ...overrides,
  });
  return document.querySelector('.js-gallery__slider');
}

test('renders native controls and numbered image slides with Twig defaults', () => {
  const root = renderSlider();
  expect(root.dataset).toMatchObject({
    galleryControls: 'inline',
    galleryPager: 'none',
    gallerySlidesPerView: '3',
    galleryAutoplay: 'false',
    galleryAutoplayDelay: '5000',
    galleryLoop: 'false',
  });
  const previous = root.querySelector('.js-gallery__previous');
  const next = root.querySelector('.js-gallery__next');
  expect(previous.tagName).toBe('BUTTON');
  expect(previous.textContent.trim()).toBe('Previous slide');
  expect(next.textContent.trim()).toBe('Next slide');
  expect([previous, next].every((button) => button.hidden)).toBe(true);
  expect(next.getAttribute('aria-controls')).toBe('gallery-landscapes-track');
  const viewport = root.querySelector('.swiper');
  expect(viewport.tabIndex).toBe(0);
  expect(viewport.querySelector('.swiper-wrapper').id).toBe(
    'gallery-landscapes-track',
  );
  const slides = [...viewport.querySelectorAll('.swiper-slide')];
  expect(slides.map((slide) => slide.getAttribute('aria-label'))).toEqual([
    '1 of 3',
    '2 of 3',
    '3 of 3',
  ]);
  expect(slides[0].getAttribute('role')).toBe('group');
  expect(slides[0].getAttribute('aria-roledescription')).toBe('slide');
  expect(slides[0].querySelector('figcaption').textContent).toContain(
    'Above the clouds',
  );
  expect(slides[0].querySelector('figcaption').textContent).toContain(
    'Archive',
  );
  expect(slides[1].querySelector('figcaption')).toBeNull();
  expect(root.querySelector('.js-gallery__toggle')).toBeNull();
});

test('preserves caller labels and loads only the first view eagerly', () => {
  const root = renderSlider({
    gallery__autoplay: true,
    gallery__autoplay_delay: 50,
    gallery__controls: 'none',
    gallery__pager: 'active-state',
    gallery__slides_per_view: 1,
    gallery__slide_label: 'Image @index out of @total',
    gallery__pager_label: 'Select @slide',
    gallery__pause_label: 'Stop this slideshow',
    gallery__play_label: 'Start this slideshow',
  });
  expect(root.querySelector('.js-gallery__previous')).toBeNull();
  expect(
    root.querySelector('.js-gallery__pager').dataset.galleryPagerLabel,
  ).toBe('Select @slide');
  expect(root.dataset.galleryAutoplayDelay).toBe('1000');
  const toggle = root.querySelector('.js-gallery__toggle');
  expect(toggle.hidden).toBe(true);
  expect(toggle.textContent).toContain('Stop this slideshow');
  expect(toggle.textContent).toContain('Start this slideshow');
  expect(root.querySelector('.swiper-slide').getAttribute('aria-label')).toBe(
    'Image 1 out of 3',
  );
  expect(
    [...root.querySelectorAll('img')].map((image) =>
      image.getAttribute('loading'),
    ),
  ).toEqual(['eager', 'lazy', 'lazy']);
});

test('a one-image scroll fallback adds no redundant viewport tab stop', () => {
  const root = renderSlider({ gallery__items: [photos[0]] });
  expect(root.querySelector('.swiper').hasAttribute('tabindex')).toBe(false);
});
