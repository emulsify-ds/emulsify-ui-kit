/**
 * @file Verifies Media Box rendering and supported inputs.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { compileTemplate, loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:media-box');

function render(props) {
  document.body.innerHTML = template.render(props);
  return document.body.firstElementChild;
}

test('forwards section, image, and credit props', () => {
  const container = render({
    media_box__heading: 'Behind the lens',
    media_box__heading_level: 3,
    media_box__id: 'behind-the-lens',
    media_box__theme: 'cast-iron',
    media_box__theme__variation: 'dark',
    media_box__spacing: 'two-bottom',
    media_box__width: 'wide',
    media_box__show_background: true,
    media_box__container__modifiers: ['example'],
    media_box__attributes: { class: 'extra', 'data-test': 'media' },
    media_box__image__src: '/camera.png',
    media_box__image__alt: 'A film camera on a tripod',
    media_box__image__srcset: '/camera.png 847w',
    media_box__image__sizes: '100vw',
    media_box__image__fetchpriority: 'high',
    media_box__image__caption: 'A camera set up for a location shoot.',
    media_box__image__credit: 'Photography team',
  });

  expect(container.id).toBe('section-behind-the-lens');
  expect(container.dataset).toMatchObject({
    componentTheme: 'cast-iron dark',
    componentSpacing: 'two-bottom',
    componentWidth: 'wide',
    componentBg: 'true',
  });
  expect(container.classList.contains('container--example')).toBe(true);
  expect(container.classList.contains('extra')).toBe(true);
  expect(container.dataset.test).toBe('media');
  expect(container.querySelector('h3').textContent).toBe('Behind the lens');
  const media = container.querySelector('.media-box');
  const image = media.querySelector('figure img');
  expect(image.getAttribute('alt')).toBe('A film camera on a tripod');
  expect(image.getAttribute('srcset')).toBe('/camera.png 847w');
  expect(image.getAttribute('sizes')).toBe('100vw');
  expect(image.getAttribute('fetchpriority')).toBe('high');
  expect(image.getAttribute('loading')).toBe('eager');
  expect(media.querySelector('figcaption').textContent).toContain(
    'A camera set up for a location shoot.',
  );
  expect(media.querySelector('.image__credit').textContent).toBe(
    'Photography team',
  );
});

test('retains the legacy image source and honors false caption and credit flags', () => {
  const container = render({
    media_box__media: '/camera.png',
    media_box__image__decorative: true,
    media_box__caption: 'Legacy caption',
    media_box__copyright: 'Legacy credit',
    media_box__show_caption: false,
    media_box__show_copyright: false,
  });

  const image = container.querySelector('img');
  expect(image.getAttribute('src')).toBe('/camera.png');
  expect(image.getAttribute('alt')).toBe('');
  expect(container.querySelector('figcaption')).toBeNull();
});

test('renders titled native video and forwards its captions track', () => {
  const container = render({
    media_box__type: 'video',
    media_box__video__title: 'A bee on a flower',
    media_box__video__sources: [{ src: '/bee.mp4', type: 'video/mp4' }],
    media_box__video__tracks: [
      { src: '/bee.vtt', kind: 'captions', srclang: 'en', default: true },
    ],
    media_box__video__caption: 'Watch the bee move across the petals.',
  });

  const video = container.querySelector('video[controls]');
  expect(video.getAttribute('aria-label')).toBe('A bee on a flower');
  expect(video.querySelector('source').getAttribute('src')).toBe('/bee.mp4');
  expect(
    video.querySelector('track[kind="captions"][default]').getAttribute('src'),
  ).toBe('/bee.vtt');
  expect(container.querySelector('figcaption').textContent).toContain(
    'Watch the bee move across the petals.',
  );
});

test('renders an embedded media content block in place of generated media', () => {
  const template =
    compileTemplate(`{% embed 'emulsify-ui-kit:media-box' with { media_box__image__src: '/camera.png' } %}
      {% block media_box__media_content %}<audio controls src="/clip.mp3"></audio>{% endblock %}
    {% endembed %}`);
  document.body.innerHTML = template.render({});

  expect(document.querySelector('.media-box audio[controls]')).not.toBeNull();
  expect(document.querySelector('img')).toBeNull();
});

test('omits generated media when no image or video source is available', () => {
  const container = render({ media_box__heading: 'Coming soon' });

  expect(container.querySelector('.media-box')).toBeNull();
  expect(container.querySelector('h2').textContent).toBe('Coming soon');
});
