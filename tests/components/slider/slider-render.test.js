/**
 * @file Verifies rendered Slider contents, labels, and progressive controls.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate, compileTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:slider');
const mediaBox = loadTemplate('emulsify-ui-kit:media-box');
const teaser = loadTemplate('emulsify-ui-kit:teaser');
const slide = loadTemplate('@components/slider/_slider-slide.twig');

const media = mediaBox.render({
  media_box__type: 'image',
  media_box__width: 'full',
  media_box__spacing: 'none',
  media_box__image: {
    src: '/mountain.webp',
    alt: 'Mountain peak',
    caption: 'Above the clouds',
    credit: 'Archive',
    loading: 'lazy',
  },
});
const reading = teaser.render({
  teaser__heading: 'Explore the forest',
  teaser__url: '/forest',
  teaser__summary: 'Follow the trail through the redwoods.',
});
const items = [{ content: media }, { content: reading }];

function renderSlider(overrides = {}) {
  document.body.innerHTML = template.render({
    slider__id: 'landscapes',
    slider__items: items,
    ...overrides,
  });
  return document.querySelector('.js-slider__slider');
}

test('renders native controls and numbered slides with Twig defaults', () => {
  const root = renderSlider();
  expect(document.querySelector('.js-slider').getAttribute('aria-label')).toBe(
    'Slides',
  );
  expect(root.dataset).toMatchObject({
    sliderControls: 'inline',
    sliderPager: 'none',
    sliderSlidesPerView: '3',
    sliderAutoplay: 'false',
    sliderAutoplayDelay: '5000',
    sliderLoop: 'false',
  });
  const previous = root.querySelector('.js-slider__previous');
  const next = root.querySelector('.js-slider__next');
  expect(previous.tagName).toBe('BUTTON');
  expect(previous.textContent.trim()).toBe('Previous slide');
  expect(next.textContent.trim()).toBe('Next slide');
  expect([previous, next].some((button) => button.hidden)).toBe(false);
  expect(previous.disabled).toBe(true);
  expect(next.disabled).toBe(false);
  expect(next.getAttribute('aria-controls')).toBe('slider-landscapes-track');
  const viewport = root.querySelector('.js-slider__viewport');
  expect(viewport.tabIndex).toBe(0);
  expect(viewport.id).toBe('slider-landscapes-track');
  expect(next.nextElementSibling).toBe(viewport);
  const slides = [
    ...viewport.querySelectorAll('.js-slider__track > .js-slider__slide'),
  ];
  expect(slides.map((item) => item.getAttribute('aria-label'))).toEqual([
    '1 of 2',
    '2 of 2',
  ]);
  expect(slides[0].getAttribute('role')).toBe('group');
  expect(slides[0].getAttribute('aria-roledescription')).toBe('slide');
  expect(root.querySelector('.js-slider__toggle')).toBeNull();
  const status = root.querySelector('[role="status"]');
  expect(status.getAttribute('aria-live')).toBe('polite');
  expect(status.textContent).toBe('');
});

test('renders Media Box and Teaser markup without formatting the children', () => {
  const root = renderSlider();
  const slides = root.querySelectorAll('.js-slider__slide');
  const standalone = document.createElement('div');
  standalone.innerHTML = media;
  expect(slides[0].firstElementChild.outerHTML).toBe(
    standalone.firstElementChild.outerHTML,
  );
  expect(slides[0].querySelector('figcaption').textContent).toContain(
    'Above the clouds',
  );
  expect(slides[0].querySelector('img').getAttribute('loading')).toBe('lazy');
  standalone.innerHTML = reading;
  expect(slides[1].firstElementChild.outerHTML).toBe(
    standalone.firstElementChild.outerHTML,
  );
  expect(slides[1].querySelector('a').getAttribute('href')).toBe('/forest');
});

test('preserves the region name and localized role descriptions and controls', () => {
  const root = renderSlider({
    slider__heading: 'Paysages',
    slider__heading_level: 3,
    slider__roledescription: 'carrousel',
    slider__slide_roledescription: 'diapositive',
    slider__autoplay: true,
    slider__autoplay_delay: 50,
    slider__controls: 'none',
    slider__pager: 'active-state',
    slider__slides_per_view: 1,
    slider__slide_label: '@index sur @total',
    slider__pager_label: 'Sélectionner @slide',
    slider__pause_label: 'Arrêter le défilement automatique',
    slider__play_label: 'Démarrer le défilement automatique',
  });
  const region = root.closest('[role="region"]');
  expect(region.getAttribute('aria-roledescription')).toBe('carrousel');
  const heading = document.getElementById(
    region.getAttribute('aria-labelledby'),
  );
  expect(heading.tagName).toBe('H3');
  expect(heading.textContent).toBe('Paysages');
  expect(root.querySelector('.js-slider__previous')).toBeNull();
  expect(root.querySelector('.js-slider__pager').dataset.sliderPagerLabel).toBe(
    'Sélectionner @slide',
  );
  expect(root.dataset.sliderAutoplayDelay).toBe('1000');
  const toggle = root.querySelector('.js-slider__toggle');
  expect(toggle.hidden).toBe(false);
  expect(toggle.dataset.sliderPlaying).toBe('true');
  expect(toggle.textContent).toContain('Arrêter le défilement automatique');
  expect(toggle.textContent).toContain('Démarrer le défilement automatique');
  const first = root.querySelector('.js-slider__slide');
  expect(first.getAttribute('aria-label')).toBe('1 sur 2');
  expect(first.getAttribute('aria-roledescription')).toBe('diapositive');
  const viewport = root.querySelector('.js-slider__viewport');
  expect(viewport.tabIndex).toBe(0);
  expect(viewport.getAttribute('aria-label')).toContain('Slide navigation');
  const markers = [...root.querySelectorAll('button.js-slider__dot')];
  expect(markers.map((button) => button.dataset.sliderIndex)).toEqual([
    '0',
    '1',
  ]);
  expect(markers.map((button) => button.getAttribute('aria-label'))).toEqual([
    'Sélectionner 1',
    'Sélectionner 2',
  ]);
  expect(markers.map((button) => button.getAttribute('aria-current'))).toEqual([
    'true',
    null,
  ]);
  expect(markers[0].getAttribute('aria-controls')).toBe(viewport.id);
});

test('renders the initial fraction with a separate silent live status', () => {
  const root = renderSlider({ slider__pager: 'current-total' });
  const pager = root.querySelector('.js-slider__pager');
  expect(pager.hidden).toBe(false);
  expect(pager.getAttribute('aria-hidden')).toBe('true');
  expect(pager.textContent.trim().replace(/\s+/g, ' ')).toBe('1 / 2');
  expect(root.querySelector('.js-slider__status').textContent).toBe('');
});

test('only enables previous at the initial position for a possible loop', () => {
  const renderLoop = (sliderItems) =>
    renderSlider({
      slider__items: sliderItems,
      slider__loop: true,
    }).querySelector('.js-slider__previous');
  expect(renderLoop(items).disabled).toBe(true);
  expect(renderLoop([...items, items[0]]).disabled).toBe(false);
});

test('uses composed slides from the slide partial in place of the items', () => {
  const root = renderSlider({
    slider__pager: 'active-state',
    slider__slides_content: slide.render({
      slider__slide_content: '<a href="/river">Explore the river</a>',
      slider__slide_index: 1,
      slider__slide_total: 1,
      slider__slide_label: '@index sur @total',
      slider__slide_roledescription: 'diapositive',
    }),
  });
  const slides = root.querySelectorAll('.js-slider__track > .js-slider__slide');
  expect(slides).toHaveLength(1);
  expect(slides[0].getAttribute('aria-label')).toBe('1 sur 1');
  expect(slides[0].getAttribute('aria-roledescription')).toBe('diapositive');
  expect(slides[0].querySelector('a').textContent).toBe('Explore the river');
  const pager = root.querySelector('.js-slider__pager');
  expect(pager.hidden).toBe(false);
  expect(pager.children).toHaveLength(0);
});

test('accepts a slot block override from an embedded Slider', () => {
  const embedded = compileTemplate(`
    {% embed 'emulsify-ui-kit:slider' %}
      {% block slider__slides_content %}
        {{ include('@components/slider/_slider-slide.twig', {
          slider__slide_content: '<p>Composed slide</p>',
          slider__slide_index: 1,
          slider__slide_total: 1,
        }, with_context: false) }}
      {% endblock %}
    {% endembed %}
  `);
  document.body.innerHTML = embedded.render({ slider__items: items });
  const slides = document.querySelectorAll(
    '.js-slider__track > .js-slider__slide',
  );
  expect(slides).toHaveLength(1);
  expect(slides[0].textContent.trim()).toBe('Composed slide');
});

test('a one-slide fallback adds no redundant arrows, autoplay, or viewport tab stop', () => {
  const root = renderSlider({
    slider__items: [items[0]],
    slider__autoplay: true,
  });
  expect(
    root.querySelector('.js-slider__viewport').hasAttribute('tabindex'),
  ).toBe(false);
  expect(root.querySelector('.js-slider__previous')).toBeNull();
  expect(root.querySelector('.js-slider__next')).toBeNull();
  expect(root.querySelector('.js-slider__toggle')).toBeNull();
});

test('keeps caller attributes on the section and static hooks on the inner elements', () => {
  const root = renderSlider({
    slider__attributes: { class: ['local-context'], 'data-example': 'value' },
    slider__base_class: 'feature-slider',
    slider__blockname: 'feature',
  });
  const section = document.querySelector('section#section-landscapes');
  expect(section.classList.contains('local-context')).toBe(true);
  expect(section.dataset.example).toBe('value');
  expect(
    section.querySelector('.feature__feature-slider.js-slider'),
  ).not.toBeNull();
  expect(
    root.querySelector('.feature-slider__slide.js-slider__slide'),
  ).not.toBeNull();
});
