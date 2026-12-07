/**
 * @file Verifies Text with Media rendering and supported inputs.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:text-with-media');

function render({ text_with_media__image: image, ...props }) {
  document.body.innerHTML = template.render({
    text_with_media__heading: 'Film an interview',
    text_with_media__text: '<p>Practice with a camera.</p>',
    text_with_media__image: {
      src: '/camera.png',
      alt: 'Video camera on a tripod',
      ...image,
    },
    ...props,
  });
  return document.body.firstElementChild;
}

const displays = ['side-by-side', 'text-wrap', 'spotlight'];
const placements = displays.flatMap((display) => [
  [display, 'left'],
  [display, 'right'],
]);

test.each(placements)(
  'keeps the heading, media, and body in order for %s with %s alignment',
  (display, alignment) => {
    const section = render({
      text_with_media__display: display,
      text_with_media__media_alignment: alignment,
      text_with_media__focus: 'media',
      text_with_media__overline: 'Workshop series',
      text_with_media__heading_level: 3,
      text_with_media__image: { caption: 'A location shoot' },
    });
    const component = section.querySelector('.text-with-media');
    expect([...component.children].map(({ className }) => className)).toEqual([
      'text-with-media__header',
      'text-with-media__media',
      'text-with-media__body',
    ]);
    const [header, media, body] = component.children;

    expect(component.dataset).toMatchObject({
      componentDisplay: display,
      mediaType: 'image',
      mediaAlignment: alignment,
      componentFocus: 'media',
    });
    expect(header.firstElementChild.textContent).toBe('Workshop series');
    expect(header.querySelector('h3').textContent).toBe('Film an interview');
    expect(media.querySelector('img').alt).toBe('Video camera on a tripod');
    expect(media.querySelector('figcaption').textContent.trim()).toBe(
      'A location shoot',
    );
    expect(body.querySelector('p').textContent).toBe('Practice with a camera.');
  },
);

test.each(['equal', 'media', 'text'])(
  'writes the %s focus attribute',
  (focus) => {
    const section = render({ text_with_media__focus: focus });
    expect(
      section.querySelector('.text-with-media').dataset.componentFocus,
    ).toBe(focus);
  },
);

test('uses the defaults for unknown layout and media values', () => {
  const section = render({
    text_with_media__display: 'unknown',
    text_with_media__media_type: 'unknown',
    text_with_media__media_alignment: 'unknown',
    text_with_media__focus: 'unknown',
  });
  expect(section.querySelector('.text-with-media').dataset).toMatchObject({
    componentDisplay: 'side-by-side',
    mediaType: 'image',
    mediaAlignment: 'left',
    componentFocus: 'equal',
  });
  expect(section.querySelector('.text-with-media__media img')).not.toBeNull();
  expect(section.querySelector('video')).toBeNull();
});

test('forwards image fetch priority', () => {
  const section = render({ text_with_media__image: { fetchpriority: 'high' } });
  const image = section.querySelector('.text-with-media__media img');

  expect(image.getAttribute('fetchpriority')).toBe('high');
  expect(image.getAttribute('loading')).toBe('eager');
});

test('forwards section settings and renders up to two links', () => {
  const section = render({
    text_with_media__width: 'wide',
    text_with_media__theme: 'cast-iron',
    text_with_media__theme__variation: 'dark',
    text_with_media__show_background: true,
    text_with_media__spacing: 'two',
    text_with_media__id: 'workshop',
    text_with_media__container__modifiers: ['feature'],
    text_with_media__ctas: [
      { content: 'View workshop dates', url: '/workshop' },
      { content: 'Read the guide', url: '/guide' },
      { content: 'Browse courses', url: '/courses' },
    ],
  });
  expect(section.id).toBe('section-workshop');
  expect(section.classList.contains('container--feature')).toBe(true);
  expect(section.dataset).toMatchObject({
    componentWidth: 'wide',
    componentTheme: 'cast-iron dark',
    componentBg: 'true',
    componentSpacing: 'two',
  });
  const actions = [...section.querySelectorAll('a.cta')];
  expect(actions.map((action) => action.getAttribute('href'))).toEqual([
    '/workshop',
    '/guide',
  ]);
  expect(actions.map((action) => action.dataset.ctaVariant)).toEqual([
    'primary',
    'secondary',
  ]);
});

test('forwards the native video source, text track, poster, labels, and credits', () => {
  const section = render({
    text_with_media__media_type: 'video',
    text_with_media__video__title: 'Filming an interview',
    text_with_media__video__sources: [
      { src: '/interview.mp4', type: 'video/mp4' },
    ],
    text_with_media__video__tracks: [
      {
        src: '/interview.en.vtt',
        kind: 'captions',
        srclang: 'en',
        label: 'English',
        default: true,
      },
    ],
    text_with_media__video__poster: '/interview-poster.png',
    text_with_media__video__autoplay: true,
    text_with_media__video__loop: true,
    text_with_media__video__caption: 'A camera operator records a speaker.',
    text_with_media__video__credit: 'Workshop team',
    text_with_media__video__unsupported_text: 'Video playback is unavailable.',
    text_with_media__video__play_label: 'Play interview',
    text_with_media__video__pause_label: 'Pause interview',
  });
  const media = section.querySelector('.text-with-media__media');
  const video = media.querySelector('video');
  expect(section.querySelector('.text-with-media').dataset.mediaType).toBe(
    'video',
  );
  expect(video.getAttribute('aria-label')).toBe('Filming an interview');
  expect(video.getAttribute('poster')).toBe('/interview-poster.png');
  expect(video.controls).toBe(true);
  expect(video.defaultMuted).toBe(true);
  expect(video.loop).toBe(true);
  expect(video.textContent).toContain('Video playback is unavailable.');
  expect(video.querySelector('source').getAttribute('src')).toBe(
    '/interview.mp4',
  );
  expect(video.querySelector('source').type).toBe('video/mp4');
  const track = video.querySelector('track');
  expect(track.getAttribute('src')).toBe('/interview.en.vtt');
  expect([track.kind, track.srclang, track.label, track.default]).toEqual([
    'captions',
    'en',
    'English',
    true,
  ]);
  expect(media.querySelector('figcaption').textContent).toContain(
    'A camera operator records a speaker.',
  );
  expect(media.querySelector('.video__credit').textContent).toBe(
    'Workshop team',
  );
  expect(media.querySelector('.js-video__toggle').dataset).toMatchObject({
    videoPlayLabel: 'Play interview',
    videoPauseLabel: 'Pause interview',
  });
  expect(section.querySelector('img')).toBeNull();
});

test('forwards embed settings and supplies the fallback video title', () => {
  const section = render({
    text_with_media__media_type: 'video',
    text_with_media__video__type: 'embed',
    text_with_media__video__title: ' ',
    text_with_media__video__embed_url: '/player/interview',
    text_with_media__video__aspect_ratio: '4:3',
  });
  const iframe = section.querySelector('.text-with-media__media iframe');
  expect(iframe.getAttribute('src')).toBe('/player/interview');
  expect(iframe.title).toBe('Video player');
  expect(iframe.parentElement.dataset.videoRatio).toBe('4:3');
});

test.each(['image', 'video'])(
  'renders the media slot in place of %s',
  (type) => {
    const section = render({
      text_with_media__media_type: type,
      text_with_media__video__sources: [{ src: '/interview.mp4' }],
      text_with_media__media_content: '<div>Composed media</div>',
    });

    const media = section.querySelector('.text-with-media__media');
    expect(media.textContent.trim()).toBe('Composed media');
    expect(media.querySelector('img, video')).toBeNull();
  },
);

test('omits the media wrapper when the image has no alternative text', () => {
  const section = render({ text_with_media__image: { alt: '' } });

  expect(section.querySelector('.text-with-media__media')).toBeNull();
});
