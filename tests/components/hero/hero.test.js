/**
 * @file Verifies Hero rendering and supported inputs.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:hero');

function render(props) {
  document.body.innerHTML = template.render({
    hero__heading: 'Make something new',
    ...props,
  });
  return document.body.firstElementChild;
}

test('opts into an entrance only with an explicit boolean', () => {
  for (const value of [undefined, false, null, 'false']) {
    expect(
      render({ hero__entrance: value }).dataset.heroEntrance,
    ).toBeUndefined();
  }
  expect(render({ hero__entrance: true }).dataset.heroEntrance).toBe('true');
});

test('only opts the primary action into pointer light', () => {
  const hero__ctas = [
    { content: 'Visit', url: '/visit' },
    { content: 'Plan', url: '/plan' },
  ];
  expect(
    render({ hero__ctas }).querySelector(
      '.js-hero__action, [data-pointer-light]',
    ),
  ).toBeNull();
  const hero = render({ hero__ctas, hero__pointer_light: true });
  expect([
    ...hero.querySelectorAll('.js-hero__action, [data-pointer-light]'),
  ]).toEqual([hero.querySelector('.cta--primary')]);
});

test('passes shared Container props and renders a labelled section', () => {
  const section = render({
    hero__heading_level: 2,
    hero__id: 'studio',
    hero__width: 'narrow',
    hero__colorway: 'cast-iron',
    hero__colorway__variation: 'dark',
    hero__show_background: false,
    hero__spacing: 'four',
    hero__container__modifiers: ['feature'],
    hero__attributes: { class: 'studio-hero' },
    hero__text: '<p>Tour the studio and start your next project.</p>',
  });
  const heading = section.querySelector('h2');
  expect(section.tagName).toBe('SECTION');
  expect(section.id).toBe('section-studio');
  expect(section.getAttribute('aria-labelledby')).toBe(heading.id);
  expect(section.classList.contains('container--feature')).toBe(true);
  expect(section.dataset).toMatchObject({
    componentWidth: 'narrow',
    componentColorway: 'cast-iron dark',
    componentSpacing: 'four',
  });
  expect(section.hasAttribute('data-component-bg')).toBe(false);
  expect(heading.textContent.trim()).toBe('Make something new');
  expect(heading.dataset.headingStyle).toBe('display');
  expect(section.querySelector('.studio-hero .hero__text p').textContent).toBe(
    'Tour the studio and start your next project.',
  );
});

test('limits CTA links to two and forwards icon placement', () => {
  const section = render({
    hero__ctas: [
      {
        content: 'Explore workshops',
        url: '/workshops',
        icon: 'arrow-right',
        icon_position: 'left',
      },
      { content: 'Plan a visit', url: '/visit' },
      { content: 'Browse classes', url: '/classes' },
    ],
  });
  const links = [...section.querySelectorAll('.hero__actions a')];
  expect(links.map((link) => link.getAttribute('href'))).toEqual([
    '/workshops',
    '/visit',
  ]);
  expect(links.map((link) => link.dataset.ctaVariant)).toEqual([
    'primary',
    'secondary',
  ]);
  expect(links[0].firstElementChild.tagName).toBe('svg');
});

test('defaults to an overlay with an eager, high-priority cover after the copy', () => {
  const section = render({
    hero__image: {
      src: '/workshop.jpg',
      srcset: '/small.jpg 640w, /workshop.jpg 1280w',
      width: 1280,
      height: 720,
    },
  });
  expect(section.classList.contains('container--hero')).toBe(true);
  expect(section.dataset).toMatchObject({
    heroLayout: 'overlay',
    heroHeight: 'three-quarters',
    heroAlignment: 'left',
    heroMediaPosition: 'center',
    heroMediaType: 'image',
    componentBackgroundMedia: 'true',
  });
  expect(section.querySelector('h1').dataset.headingStyle).toBe('display');
  const image = section.querySelector('.container__inner + .hero__media img');
  expect(image.getAttribute('alt')).toBe('');
  expect(image.srcset).toBe('/small.jpg 640w, /workshop.jpg 1280w');
  expect(image.sizes).toBe('100vw');
  expect(image.width).toBe(1280);
  expect(image.height).toBe(720);
  expect(image.getAttribute('loading')).toBe('eager');
  expect(image.getAttribute('fetchpriority')).toBe('high');
});

test('keeps split media after the copy and respects the requested crop and sizes', () => {
  const section = render({
    hero__layout: 'split',
    hero__alignment: 'right',
    hero__media_position: 'top',
    hero__media_alignment: 'left',
    hero__height: 'half',
    hero__image: {
      src: '/workshop.jpg',
      srcset: '/workshop.jpg 640w',
      sizes: '(max-width: 767px) 100vw, 50vw',
    },
  });
  expect(section.dataset).toMatchObject({
    heroLayout: 'split',
    heroAlignment: 'right',
    heroMediaPosition: 'top',
    heroMediaAlignment: 'left',
    heroHeight: 'half',
  });
  expect(section.dataset.componentBackgroundMedia).toBeUndefined();
  expect(section.querySelector('.hero > .hero__content')).not.toBeNull();
  const image = section.querySelector('.container__inner + .hero__media img');
  expect(image.getAttribute('alt')).toBe('');
  expect(image.srcset).toBe('/workshop.jpg 640w');
  expect(image.sizes).toBe('(max-width: 767px) 100vw, 50vw');
  expect(image.getAttribute('loading')).toBe('eager');
  expect(image.getAttribute('fetchpriority')).toBe('high');
});

test('preserves meaningful alternative text', () => {
  const informative = render({
    hero__image: {
      src: '/workshop.jpg',
      alt: 'A workbench beside a wall of tools',
      width: 1280,
    },
  });
  const image = informative.querySelector('img');
  expect(image.alt).toBe('A workbench beside a wall of tools');
  expect(image.srcset).toBe('/workshop.jpg 1280w');
});

test.each(['caption', 'credit'])(
  'keeps an image %s in the foreground',
  (key) => {
    const section = render({
      hero__layout: 'overlay',
      hero__image: { src: '/workshop.jpg', [key]: 'A note about the photo' },
    });
    expect(section.dataset.heroLayout).toBe('split');
    expect(section.dataset.componentBackgroundMedia).toBeUndefined();
    expect(section.querySelector('figcaption').textContent.trim()).toBe(
      'A note about the photo',
    );
  },
);

test('uses the browser priority when the hero image priority is auto', () => {
  const section = render({
    hero__image: { src: '/workshop.jpg', fetchpriority: 'auto' },
  });

  expect(section.querySelector('img').hasAttribute('fetchpriority')).toBe(
    false,
  );
});

test('supports composed media or a copy-only section', () => {
  const composed = render({
    hero__image: { src: '/workshop.jpg' },
    hero__media_content: '<p class="custom-media">Studio floor plan</p>',
  });
  expect(composed.querySelector('.hero__media .custom-media')).not.toBeNull();
  expect(composed.querySelector('img')).toBeNull();

  const copyOnly = render({
    hero__media_type: 'none',
    hero__gradient: 'option-2',
    hero__texture: 'contour',
    hero__image: { src: '/workshop.jpg' },
  });
  expect(copyOnly.querySelector('h1')).not.toBeNull();
  expect(copyOnly.querySelector('.hero__media')).toBeNull();
  expect(copyOnly.dataset.componentBackgroundMedia).toBeUndefined();
  expect(copyOnly.dataset.componentGradient).toBe('option-2');
  expect(copyOnly.dataset.componentTexture).toBe('contour');
});

test.each(['overlay', 'split'])(
  'enhances %s background playback without native autoplay',
  (layout) => {
    const section = render({
      hero__layout: layout,
      hero__media_type: 'video',
      hero__video: {
        background: true,
        sources: [{ src: '/ambient.mp4', type: 'video/mp4' }],
        poster: '/ambient.jpg',
      },
    });
    const player = section.querySelector('[data-video-autoplay="true"]');
    const video = player.querySelector('video');
    expect(section.dataset.heroLayout).toBe(layout);
    const cover = layout === 'overlay' ? 'true' : undefined;
    expect(section.dataset.componentBackgroundMedia).toBe(cover);
    expect(player.dataset.videoCover).toBe(cover);
    expect(player.dataset.videoDecorative).toBe('true');
    expect(video.hasAttribute('autoplay')).toBe(false);
    expect(video.hasAttribute('muted')).toBe(true);
    expect(video.loop).toBe(true);
    expect(video.controls).toBe(true);
    expect(video.poster).toMatch(/\/ambient\.jpg$/);
    expect(
      player.querySelector('.js-video__toggle').dataset.videoPauseLabel,
    ).toBe('Pause video');
  },
);

test('keeps informative video paused with native controls and forwards text tracks', () => {
  const section = render({
    hero__media_type: 'video',
    hero__image: { src: '/tour.jpg' },
    hero__video: {
      title: 'Tour the studio',
      sources: [{ src: '/tour.mp4' }],
      tracks: [{ src: '/tour-captions.vtt', srclang: 'en' }],
    },
  });
  const video = section.querySelector('video');
  expect(section.dataset.heroLayout).toBe('split');
  expect(section.dataset.componentBackgroundMedia).toBeUndefined();
  expect(video.getAttribute('aria-label')).toBe('Tour the studio');
  expect(video.getAttribute('poster')).toBe('/tour.jpg');
  expect(video.querySelector('track').getAttribute('src')).toBe(
    '/tour-captions.vtt',
  );
  expect(video.controls).toBe(true);
  expect(section.querySelector('[data-video-autoplay="true"]')).toBeNull();
});
