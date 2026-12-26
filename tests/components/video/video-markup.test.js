/**
 * @file Verifies Video's player, optional overlay, and figure markup.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { compileTemplate, loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:video');

function render(props = {}) {
  document.body.innerHTML = template.render({
    video__title: 'How to use the camera',
    video__sources: [{ src: '/demo.webm', type: 'video/webm' }],
    video__embed_url: '/player',
    ...props,
  });
  return document.body.firstElementChild;
}

it.each([
  ['html5', 'VIDEO'],
  ['embed', 'IFRAME'],
])('renders a hidden foreground overlay for %s', (type, tagName) => {
  const root = render({
    video__type: type,
    video__show_placeholder: true,
    video__aspect_ratio: '9:16',
    video__play_label: 'Play the tutorial',
  });
  const player = root.querySelector('.js-video__player');
  const media = player.querySelector(':scope > .js-video__media');
  const placeholder = player.querySelector('.js-video__placeholder');
  const button = placeholder.querySelector('.js-video__play');
  const label = button.querySelector('.video__play-label.visually-hidden');
  const icon = button.querySelector('.video__play-icon');

  expect(player.dataset.videoRatio).toBe('9:16');
  expect(player.tabIndex).toBe(-1);
  expect(player.getAttribute('aria-label')).toBe('How to use the camera');
  expect(media.tagName).toBe(tagName);
  if (type === 'html5') {
    expect(media.controls).toBe(true);
  } else {
    expect(media.title).toBe('How to use the camera');
  }
  expect(placeholder.hidden).toBe(true);
  expect(placeholder.querySelector('img')).toBeNull();
  expect(button.type).toBe('button');
  expect(label.textContent).toBe('Play the tutorial');
  expect(icon.getAttribute('aria-hidden')).toBe('true');
  expect(icon.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  expect(player.querySelector('.js-video__toggle')).toBeNull();
});

it.each([
  ['an explicit image', '/preview.png', '', '/preview.png', ''],
  [
    'an informative image',
    '/preview.png',
    'A camera',
    '/preview.png',
    'A camera',
  ],
  ['the poster', null, '', '/poster.png', ''],
  [
    'the poster when the overlay URL is rejected',
    'ftp://example.org/preview.png',
    '',
    '/poster.png',
    '',
  ],
])('uses %s for the overlay', (name, src, alt, expectedSrc, expectedAlt) => {
  const root = render({
    video__show_placeholder: true,
    video__placeholder_src: src,
    video__placeholder_alt: alt,
    video__poster: '/poster.png',
  });
  const image = root.querySelector('.js-video__placeholder img.image');

  expect(image.getAttribute('src')).toBe(expectedSrc);
  expect(image.getAttribute('alt')).toBe(expectedAlt);
  expect(root.querySelector('video').getAttribute('poster')).toBe(
    '/poster.png',
  );
});

it('omits unsafe images while keeping the play control', () => {
  const root = render({
    video__show_placeholder: true,
    video__placeholder_src: 'ftp://example.org/preview.png',
    video__poster: 'ftp://example.org/poster.png',
  });

  expect(root.querySelector('.js-video__placeholder img')).toBeNull();
  expect(
    root.querySelector('.js-video__play .video__play-label').textContent,
  ).toBe('Play video');
  expect(root.querySelector('video').hasAttribute('poster')).toBe(false);
});

it('accepts rendered native media in place of the source props', () => {
  const root = render({
    video__sources: [],
    video__embed_url: null,
    video__media_content:
      '<div><video controls src="/formatter.mp4"></video></div>',
  });
  const media = root.querySelector('.video__media--slotted.js-video__media');
  const video = media.querySelector('video');

  expect(video.controls).toBe(true);
  expect(video.getAttribute('src')).toBe('/formatter.mp4');
  expect(media.hasAttribute('inert')).toBe(false);
});

it('accepts isolated media and artwork block overrides', () => {
  const embedded = compileTemplate(`
    {% embed 'emulsify-ui-kit:video' with {
      video__type: 'embed',
      video__title: 'Camera tutorial',
      video__attributes: { id: 'media-video' },
      video__show_placeholder: true,
      video__placeholder_src: '/fallback.png'
    } only %}
      {% block video__media_content %}
        <div><iframe title="Formatter player" src="/provider"></iframe></div>
      {% endblock %}
      {% block video__placeholder_content %}
        <picture><img src="/formatter.jpg" alt=""></picture>
      {% endblock %}
    {% endembed %}
  `);
  document.body.innerHTML = embedded.render({});
  const root = document.body.firstElementChild;
  const placeholder = root.querySelector('.js-video__placeholder');

  expect(root.id).toBe('media-video');
  expect(root.querySelector('.video__media--slotted iframe').title).toBe(
    'Formatter player',
  );
  expect(placeholder.hidden).toBe(true);
  expect(
    placeholder.querySelector('[inert] picture img').getAttribute('src'),
  ).toBe('/formatter.jpg');
  expect(placeholder.querySelector('.js-video__play').textContent.trim()).toBe(
    'Play video',
  );
});

it('falls back to generated markup for an empty slot', () => {
  const root = render({ video__media_content: '  ' });
  expect(root.querySelector('.js-video__media').tagName).toBe('VIDEO');
});

it.each([undefined, false])(
  'keeps native controls with placeholder flag %s',
  (flag) => {
    const root = render({
      video__show_placeholder: flag,
      video__placeholder_src: '/preview.png',
      video__poster: '/poster.png',
    });

    expect(root.querySelector('.js-video__placeholder')).toBeNull();
    expect(root.querySelector('.js-video__toggle')).toBeNull();
    expect(root.querySelector('video').controls).toBe(true);
  },
);

it('keeps a separate background toggle without a foreground overlay', () => {
  const root = render({
    video__autoplay: true,
    video__loop: true,
    video__show_placeholder: true,
    video__poster: '/poster.png',
    video__play_label: 'Resume the background',
    video__pause_label: 'Pause the background',
  });
  const media = root.querySelector('video');
  const toggle = root.querySelector('.video__controls > .js-video__toggle');

  expect(root.dataset.videoAutoplay).toBe('true');
  expect(root.querySelector('.js-video__placeholder')).toBeNull();
  expect(toggle.hidden).toBe(true);
  expect(toggle.type).toBe('button');
  expect(toggle.textContent).toBe('Resume the background');
  expect(toggle.dataset.videoPauseLabel).toBe('Pause the background');
  expect(media.controls).toBe(true);
  expect(media.loop).toBe(true);
  expect(media.hasAttribute('muted')).toBe(true);
  expect(media.autoplay).toBe(false);
});

it.each([
  [undefined, undefined, true, true],
  [null, null, true, true],
  [false, true, false, true],
  [true, false, true, false],
  [false, false, false, false],
])(
  'honors caption %s and credit %s flags',
  (captionFlag, creditFlag, hasCaption, hasCredit) => {
    const root = render({
      video__caption: 'Camera tutorial',
      video__credit: 'Example footage',
      video__show_caption: captionFlag,
      video__show_credit: creditFlag,
    });

    expect(root.tagName).toBe(hasCaption || hasCredit ? 'FIGURE' : 'DIV');
    expect(root.querySelector('figcaption.video__figcaption') !== null).toBe(
      hasCaption || hasCredit,
    );
    expect(
      root.querySelector('figcaption > span.video__caption')?.textContent,
    ).toBe(hasCaption ? 'Camera tutorial' : undefined);
    expect(
      root.querySelector('figcaption > small.video__credit')?.textContent,
    ).toBe(hasCredit ? 'Example footage' : undefined);
  },
);

it('renders no figure for enabled but empty attribution', () => {
  const root = render({
    video__caption: ' ',
    video__credit: '',
    video__show_caption: true,
    video__show_credit: true,
  });

  expect(root.tagName).toBe('DIV');
  expect(root.querySelector('figcaption')).toBeNull();
});

it.each([
  [undefined, 'metadata'],
  ['none', 'none'],
  ['metadata', 'metadata'],
  ['auto', 'auto'],
  ['unknown', 'metadata'],
])('renders native preload %s as %s', (value, expected) => {
  const root = render({ video__preload: value });

  expect(root.querySelector('video').preload).toBe(expected);
});
