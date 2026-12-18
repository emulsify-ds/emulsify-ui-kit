/**
 * @file Verifies Banner rendering and supported inputs.
 */

import { createTwigTestRenderer, readTwigAsset } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:banner');

function renderBanner(props) {
  document.body.innerHTML = template.render({
    banner__heading: 'Library workshops',
    ...props,
  });
  return document.body.firstElementChild;
}

test('derives stable section and heading IDs from the section anchor suffix', () => {
  const props = {
    banner__id: 'library-workshops',
    banner__heading_level: 3,
    banner__colorway: 'cast-iron',
    banner__colorway__variation: 'dark',
    banner__show_background: false,
    banner__width: 'full',
    banner__spacing: 'two',
    banner__texture: 'waves',
    banner__container__modifiers: ['programs'],
  };
  const section = renderBanner(props);
  const heading = section.querySelector('h3');
  expect(section.tagName).toBe('SECTION');
  expect(section.id).toBe('section-library-workshops');
  expect(heading.id).toBe('banner-heading-library-workshops');
  expect(section.getAttribute('aria-labelledby')).toBe(heading.id);
  expect(section.classList.contains('container--banner')).toBe(true);
  expect(section.classList.contains('container--programs')).toBe(true);
  expect(section.dataset).toMatchObject({
    componentWidth: 'full',
    componentColorway: 'cast-iron dark',
    componentSpacing: 'two',
    componentTexture: 'waves',
  });
  expect(section.dataset.componentBg).toBeUndefined();
  expect(renderBanner(props).querySelector('h3').id).toBe(heading.id);
});

test('uses the default section layout and inherits the colorway when no colorway is supplied', () => {
  const section = renderBanner({});

  expect(section.dataset).toMatchObject({
    componentWidth: 'wide',
    componentAlignment: 'center',
    componentSpacing: 'two',
    componentTexture: 'dot-grid',
  });
  expect(section.dataset.componentColorway).toBeUndefined();
  expect(section.dataset.componentGradient).toBeUndefined();
  expect(section.querySelector('.banner').dataset.bannerStyle).toBe(
    'color-block',
  );
  expect(section.querySelector('.banner').dataset.bannerAlignment).toBe('left');
  expect(section.querySelector('h2').id).toBe('');
  expect(section.hasAttribute('aria-labelledby')).toBe(false);
  expect(section.querySelector('.banner__media')).toBeNull();
});

test('omits the pattern when the caller disables texture', () => {
  const section = renderBanner({ banner__texture: 'none' });
  expect(section.dataset.componentTexture).toBeUndefined();
});

test('renders one action as a primary CTA and preserves the supplied icon position', () => {
  const section = renderBanner({
    banner__ctas: [
      {
        content: 'Browse workshops',
        url: '/workshops',
        icon: 'arrow-right',
        icon_position: 'left',
      },
      { content: '', url: '/hours' },
    ],
  });
  const actions = section.querySelectorAll('.banner__actions > a.cta');

  expect(actions).toHaveLength(1);
  expect(actions[0].getAttribute('href')).toBe('/workshops');
  expect(actions[0].dataset.ctaVariant).toBe('primary');
  expect(actions[0].firstElementChild.matches('svg.cta__icon')).toBe(true);
});

test('renders up to two actions as links with icons after each label', () => {
  const section = renderBanner({
    banner__ctas: [
      {
        content: 'Browse workshops',
        url: '/workshops',
        icon: 'chevron-right',
        icon_position: 'left',
      },
      { content: 'See library hours', url: '/hours' },
      { content: 'Find a library', url: '/locations' },
    ],
  });
  const actions = [...section.querySelectorAll('.banner__actions > a.cta')];

  expect(actions.map((action) => action.getAttribute('href'))).toEqual([
    '/workshops',
    '/hours',
  ]);
  expect(actions.map((action) => action.dataset.ctaVariant)).toEqual([
    'link',
    'link',
  ]);
  const icons = ['chevron-right', 'arrow-right'];
  actions.forEach((action, index) => {
    const icon = action.lastElementChild;
    expect(icon.matches('svg.cta__icon')).toBe(true);
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    const artwork = new DOMParser().parseFromString(
      readTwigAsset(`@assets/icons/${icons[index]}.svg`),
      'image/svg+xml',
    );
    expect(icon.querySelector('path').getAttribute('d')).toBe(
      artwork.querySelector('path').getAttribute('d'),
    );
  });
});

test.each(['left', 'center', 'right'])(
  'sets %s copy alignment and places copy before the image in source order',
  (alignment) => {
    const section = renderBanner({
      banner__media_type: 'image',
      banner__image: {
        src: '/workshop.jpg',
        alt: 'A camera on a tripod',
        srcset: '/workshop.jpg 847w',
        sizes: '66vw',
      },
      banner__video: {
        sources: [{ src: '/tour.mp4' }],
      },
      banner__alignment: alignment,
    });
    const banner = section.querySelector('.banner');

    expect(banner.dataset.bannerAlignment).toBe(alignment);
    expect([...banner.children].map((child) => child.className)).toEqual([
      'banner__content',
      'banner__media',
    ]);
    const image = banner.querySelector('img');
    expect(image.alt).toBe('A camera on a tripod');
    expect(image.srcset).toBe('/workshop.jpg 847w');
    expect(image.sizes).toBe('66vw');
    expect(image.getAttribute('loading')).toBe('eager');
    expect(banner.querySelector('video')).toBeNull();
  },
);

test('defaults to the image even when video sources are present', () => {
  const section = renderBanner({
    banner__image: {
      src: '/workshop.jpg',
      alt: 'A camera on a tripod',
      srcset: '/workshop.jpg 847w',
      fetchpriority: 'low',
    },
    banner__video: {
      sources: [{ src: '/tour.mp4' }],
    },
  });

  expect(section.querySelector('.banner__media img').sizes).toBe('100vw');
  expect(
    section.querySelector('.banner__media img').getAttribute('fetchpriority'),
  ).toBe('low');
  expect(section.querySelector('video')).toBeNull();
});

test('renders the decorative Overlay backdrop outside the inner Container width', () => {
  const section = renderBanner({
    banner__style: 'overlay',
    banner__image: {
      src: '/workshop.jpg',
      alt: 'A camera on a tripod',
      srcset: '/workshop.jpg 847w',
    },
    banner__media_caption_content: 'Library workshop',
  });

  const backdrop = section.querySelector(':scope > .banner__background');
  const banner = section.querySelector('.container__inner > .banner');
  const image = backdrop.querySelector('img');
  expect(banner.dataset.bannerStyle).toBe('overlay');
  expect(banner.querySelector('img')).toBeNull();
  expect(image.getAttribute('src')).toBe('/workshop.jpg');
  expect(image.alt).toBe('');
  expect(image.sizes).toBe('100vw');
  expect(banner.querySelector('.banner__caption').textContent.trim()).toBe(
    'Library workshop',
  );
});

test.each(['none', 'option-1', 'option-2', 'option-3'])(
  'keeps the muted Overlay video, poster and playback control with gradient %s',
  (gradient) => {
    const section = renderBanner({
      banner__style: 'overlay',
      banner__gradient: gradient,
      banner__media_type: 'video',
      banner__video: {
        sources: [{ src: '/tour.mp4' }],
        tracks: [{ src: '/captions.vtt' }],
        poster: '/preview.jpg',
        show_placeholder: true,
      },
    });
    const backdrop = section.querySelector(':scope > .banner__background');
    expect(backdrop).not.toBeNull();
    const player = backdrop.querySelector('.js-video');
    const video = player.querySelector('video');

    expect(section.querySelector('.banner').dataset.bannerStyle).toBe(
      'overlay',
    );
    expect(player.dataset).toMatchObject({
      videoAutoplay: 'true',
      videoCover: 'true',
      videoDecorative: 'true',
    });
    expect(video.defaultMuted).toBe(true);
    expect(video.loop).toBe(true);
    expect(video.playsInline).toBe(true);
    expect(video.autoplay).toBe(false);
    expect(video.getAttribute('poster')).toBe('/preview.jpg');
    expect(video.querySelector('source').getAttribute('src')).toBe('/tour.mp4');
    expect(video.querySelector('track')).toBeNull();
    expect(player.querySelector('.js-video__toggle').hidden).toBe(true);
    expect(player.querySelector('.js-video__placeholder')).toBeNull();
  },
);

test.each([
  ['missing image', {}],
  [
    'invalid image URL',
    { banner__image: { src: 'ftp://example.test/image.jpg' } },
  ],
  ['no media', { banner__media_type: 'none' }],
  [
    'an invalid video URL',
    {
      banner__media_type: 'video',
      banner__video: {
        sources: [{ src: 'ftp://example.test/tour.mp4' }],
      },
    },
  ],
  ['media slot', { banner__media_content: '<span>Composed media</span>' }],
])('falls back to Color Block when Overlay has %s', (_, props) => {
  const section = renderBanner({ banner__style: 'overlay', ...props });
  expect(section.querySelector('.banner').dataset.bannerStyle).toBe(
    'color-block',
  );
});

test.each(['none', null, true, false, 'true', 'option-4'])(
  'keeps Overlay media and its variation with gradient %j',
  (gradient) => {
    const section = renderBanner({
      banner__style: 'overlay',
      banner__gradient: gradient,
      banner__colorway: 'sea-salt',
      banner__image: { src: '/workshop.jpg', alt: '' },
    });
    expect(section.dataset.componentGradient).toBeUndefined();
    expect(section.dataset.componentColorway).toBe('sea-salt light');
    expect(section.querySelector('.banner__background img')).not.toBeNull();
  },
);

test.each(
  ['option-1', 'option-2', 'option-3'].flatMap((gradient) =>
    ['color-block', 'overlay'].map((style) => [gradient, style]),
  ),
)(
  'uses its colorway’s dark variation for %s on a %s banner',
  (gradient, style) => {
    const section = renderBanner({
      banner__style: style,
      banner__colorway: 'sea-salt',
      banner__colorway__variation: 'light',
      banner__gradient: gradient,
      banner__show_background: false,
      banner__texture: 'waves',
      banner__image: {
        src: '/workshop.jpg',
        alt: 'A camera on a tripod',
      },
    });

    expect(section.dataset).toMatchObject({
      componentColorway: 'sea-salt dark',
      componentBg: 'true',
      componentGradient: gradient,
      componentTexture: 'waves',
    });
    expect(section.querySelector('.banner').dataset.bannerStyle).toBe(style);
    const background = section.querySelector(':scope > .banner__background');
    if (style === 'overlay') {
      expect(background).not.toBeNull();
      expect(background.querySelector('img').getAttribute('src')).toBe(
        '/workshop.jpg',
      );
      expect(background.querySelector('img').alt).toBe('');
      expect(section.dataset.componentBackgroundMedia).toBe('true');
    } else {
      expect(background).toBeNull();
      expect(section.dataset.componentBackgroundMedia).toBeUndefined();
    }
    expect(Boolean(section.querySelector('.banner__media img'))).toBe(
      style === 'color-block',
    );
  },
);

test('uses the default dark colorway for a media-free gradient Overlay', () => {
  const section = renderBanner({
    banner__style: 'overlay',
    banner__gradient: 'option-1',
    banner__media_type: 'none',
    banner__texture: 'none',
  });

  expect(section.dataset.componentColorway).toBe('cast-iron dark');
  expect(section.dataset.componentGradient).toBe('option-1');
  expect(section.dataset.componentBackgroundMedia).toBeUndefined();
  expect(section.querySelector('.banner__background')).toBeNull();
  expect(section.dataset.componentTexture).toBeUndefined();
  expect(section.querySelector('.banner').dataset.bannerStyle).toBe('overlay');
});

test('keeps a composed media slot in a gradient Color Block', () => {
  const section = renderBanner({
    banner__style: 'overlay',
    banner__gradient: 'option-1',
    banner__media_content: '<span>Composed media</span>',
  });

  expect(section.querySelector('.banner').dataset.bannerStyle).toBe(
    'color-block',
  );
  expect(section.querySelector('.banner__media').textContent.trim()).toBe(
    'Composed media',
  );
});

test('renders the selected video with captions and manual playback', () => {
  const section = renderBanner({
    banner__media_type: 'video',
    banner__image: { src: '/workshop.jpg', decorative: true },
    banner__video: {
      title: 'A tour of the workshop',
      sources: [{ src: '/tour.mp4' }],
      tracks: [
        {
          src: '/captions.vtt',
          kind: 'captions',
          srclang: 'en',
          label: 'English',
        },
      ],
    },
  });
  const video = section.querySelector('video');

  expect(video.getAttribute('aria-label')).toBe('A tour of the workshop');
  expect(video.controls).toBe(true);
  expect(video.autoplay).toBe(false);
  expect(video.loop).toBe(false);
  expect(video.defaultMuted).toBe(false);
  expect(video.querySelector('track').kind).toBe('captions');
  expect(section.querySelector('img')).toBeNull();
  expect(section.querySelector('.js-video__placeholder')).toBeNull();
});

test('forwards the video play label and placeholder flag', () => {
  const section = renderBanner({
    banner__media_type: 'video',
    banner__video: {
      sources: [{ src: '/tour.mp4' }],
      poster: '/preview.jpg',
      show_placeholder: true,
      play_label: 'Play the library tour',
    },
  });
  const placeholder = section.querySelector('.js-video__placeholder');

  expect(placeholder.hidden).toBe(true);
  expect(placeholder.querySelector('img').getAttribute('src')).toBe(
    '/preview.jpg',
  );
  expect(placeholder.querySelector('.js-video__play').textContent.trim()).toBe(
    'Play the library tour',
  );
});

test('renders no media when the selected type is none', () => {
  const section = renderBanner({
    banner__media_type: 'none',
    banner__image: { src: '/workshop.jpg', decorative: true },
    banner__video: {
      sources: [{ src: '/tour.mp4' }],
    },
    banner__media_caption_content: 'Equipment in the library studio.',
  });

  expect(section.querySelector('.banner__media')).toBeNull();
});

test.each(['image', 'video', 'none'])(
  'pairs the media and caption slots in a figure with media type %s',
  (type) => {
    const section = renderBanner({
      banner__media_type: type,
      banner__image: { src: '/workshop.jpg', decorative: true },
      banner__video: {
        sources: [{ src: '/tour.mp4' }],
      },
      banner__media_content:
        '<img src="/equipment.jpg" alt="Studio equipment">',
      banner__media_caption_content: 'Equipment in the library studio.',
    });
    const figure = section.querySelector('figure.banner__media');

    expect(figure.querySelector('img').alt).toBe('Studio equipment');
    expect(figure.querySelector('figcaption').textContent.trim()).toBe(
      'Equipment in the library studio.',
    );
    expect(figure.querySelector('video')).toBeNull();
  },
);
