/**
 * @file Verifies Video rendering and supported inputs.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';
import once from '../../../node_modules/@drupal/once/src/once.js';

const { jest } = import.meta;
const { compileTemplate, loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:video');

function render(props, mediaMarkup) {
  const context = {
    video__title: 'How to use the camera',
    video__sources: [{ src: '/demo.webm', type: 'video/webm' }],
    ...props,
  };
  document.body.innerHTML =
    mediaMarkup === undefined
      ? template.render(context)
      : compileTemplate(
          `{% set media %}${mediaMarkup}{% endset %}
          {{ include('emulsify-ui-kit:video', props|merge({ video__media_content: media }), with_context: false) }}`,
        ).render({ props: context });
  return document.body.firstElementChild;
}

it('renders native controls, poster, typed sources, and captions', () => {
  const figure = render({
    video__caption: 'Camera tutorial',
    video__poster: '/camera.jpg',
    video__tracks: [
      { src: '/captions.vtt', srclang: 'en', label: 'English', default: true },
      { src: '/other.vtt', srclang: 'fr', label: 'French', default: false },
    ],
  });
  const media = figure.querySelector('video');
  const [english, french] = media.querySelectorAll('track');

  expect(figure.tagName).toBe('FIGURE');
  expect(figure.querySelector('figcaption').textContent.trim()).toBe(
    'Camera tutorial',
  );
  expect(media.controls).toBe(true);
  expect(media.poster).toMatch(/\/camera\.jpg$/);
  expect(media.querySelector('source').type).toBe('video/webm');
  expect(english.kind).toBe('captions');
  expect(english.default).toBe(true);
  expect(french.default).toBe(false);
  expect(figure.querySelector('.js-video__play')).toBeNull();
});

it('renders a named embed with the selected aspect ratio', () => {
  const element = render({
    video__type: 'embed',
    video__embed_url: '/film',
    video__aspect_ratio: '4:3',
  });

  expect(element.querySelector('iframe').title).toBe('How to use the camera');
  expect(element.querySelector('iframe').getAttribute('src')).toBe('/film');
  expect(element.querySelector('.js-video__player').dataset.videoRatio).toBe(
    '4:3',
  );
});

it('omits rejected video sources, tracks, and poster images', () => {
  expect(
    render({ video__sources: [{ src: 'ftp://example.org/film.mp4' }] }),
  ).toBeNull();

  const element = render({
    video__sources: [
      { src: 'ftp://example.org/film.mp4' },
      { src: '/film.mp4' },
    ],
    video__tracks: [
      { src: 'data:text/plain,Caption' },
      { src: '/captions.vtt' },
    ],
    video__poster: 'ftp://example.org/poster.png',
  });
  const media = element.querySelector('video');
  expect(media.querySelectorAll('source')).toHaveLength(1);
  expect(media.querySelector('source').getAttribute('src')).toBe('/film.mp4');
  expect(media.querySelectorAll('track')).toHaveLength(1);
  expect(media.querySelector('track').getAttribute('src')).toBe(
    '/captions.vtt',
  );
  expect(media.hasAttribute('poster')).toBe(false);
});

describe('video playback', () => {
  let reduceMotion;
  let motion;
  let forcedColors;
  let behavior;

  beforeAll(async () => {
    globalThis.Drupal = { behaviors: {} };
    globalThis.once = once;
    window.matchMedia = jest.fn((query) => {
      if (query === '(forced-colors: active)') return forcedColors;
      motion = new EventTarget();
      motion.matches = reduceMotion;
      return motion;
    });
    await import('../../../src/components/video/video.js');
    behavior = globalThis.Drupal.behaviors.emulsifyVideo;
  });

  beforeEach(() => {
    reduceMotion = false;
    forcedColors = new EventTarget();
    forcedColors.matches = false;
  });

  afterEach(() => {
    behavior.detach(document, {}, 'unload');
    document.body.replaceChildren();
  });

  afterAll(() => {
    delete globalThis.Drupal;
    delete globalThis.once;
    delete window.matchMedia;
  });

  function setup(props, mediaMarkup) {
    const element = render(
      {
        video__poster: '/camera.jpg',
        video__show_placeholder: true,
        ...props,
      },
      mediaMarkup,
    );
    const region = element.querySelector('.js-video__media');
    const media =
      mediaMarkup === undefined
        ? region
        : region.querySelector('video, iframe');
    if (media instanceof HTMLVideoElement) {
      let paused = true;
      Object.defineProperty(media, 'paused', { get: () => paused });
      media.play = jest.fn(async () => {
        paused = false;
        media.dispatchEvent(new Event('play'));
      });
      media.pause = jest.fn(() => {
        paused = true;
        media.dispatchEvent(new Event('pause'));
      });
    }
    return {
      element,
      region,
      media,
      placeholder: element.querySelector('.js-video__placeholder'),
      play: element.querySelector('.js-video__play'),
      toggle: element.querySelector('.js-video__toggle'),
    };
  }

  it('attaches one placeholder and transfers focus to the native player on activation', () => {
    const { element, media, placeholder, play } = setup();
    // JSDOM lacks native media controls. Supply their focusability in this test.
    media.tabIndex = 0;

    expect(placeholder.hidden).toBe(true);
    expect(media.hasAttribute('inert')).toBe(false);
    behavior.attach(element);
    behavior.attach(document);

    expect(once.filter('emulsify-video', element)).toEqual([element]);
    expect(placeholder.hidden).toBe(false);
    expect(media.hasAttribute('inert')).toBe(true);
    play.focus();

    const disabledAtFocus = jest.fn(() => play.disabled);
    media.addEventListener('focus', disabledAtFocus, { once: true });
    play.click();

    expect(once.filter('emulsify-video', element)).toEqual([element]);
    expect(media.play).toHaveBeenCalledTimes(1);
    expect(disabledAtFocus).toHaveReturnedWith(false);
    expect(document.activeElement).toBe(media);
    expect(media.hasAttribute('inert')).toBe(false);
    expect(placeholder.hasAttribute('data-video-dismissed')).toBe(true);
    expect(play.disabled).toBe(true);
    expect(media.controls).toBe(true);
  });

  it('keeps native controls and focuses the wrapper if playback and native focus are unavailable', async () => {
    const { element, media, play } = setup();
    jest.spyOn(media, 'focus').mockImplementation(() => {});
    media.play.mockRejectedValue(new DOMException('', 'NotAllowedError'));
    behavior.attach(element);
    play.focus();

    play.click();
    await Promise.resolve();

    expect(media.controls).toBe(true);
    expect(media.hasAttribute('inert')).toBe(false);
    expect(document.activeElement).toBe(
      element.querySelector('.js-video__player'),
    );
  });

  it('restores the unenhanced state and releases the once key on unload', () => {
    const { element, media, placeholder, play } = setup();
    behavior.attach(element);
    play.click();

    behavior.detach(element, {}, 'move');
    expect(placeholder.hasAttribute('data-video-dismissed')).toBe(true);
    behavior.detach(element, {}, 'unload');

    expect(placeholder.hidden).toBe(true);
    expect(media.hasAttribute('inert')).toBe(false);
    expect(play.disabled).toBe(false);
    expect(placeholder.hasAttribute('data-video-dismissed')).toBe(false);
    expect(once.filter('emulsify-video', element)).toEqual([]);
    behavior.attach(element);
    play.click();
    expect(media.play).toHaveBeenCalledTimes(2);
  });

  it('covers the entire slotted region and focuses its nested native video', () => {
    const { element, region, media, play, placeholder } = setup(
      { video__sources: [] },
      '<div><a href="/transcript">Transcript</a><div><video controls></video></div></div>',
    );
    // Inspect focus in JSDOM, which does not implement native player controls.
    media.tabIndex = 0;
    region.setAttribute('inert', '');
    behavior.attach(element);

    expect(placeholder.hidden).toBe(false);
    expect(region.hasAttribute('inert')).toBe(true);
    expect(media.hasAttribute('inert')).toBe(false);
    play.focus();
    play.click();

    expect(region.hasAttribute('inert')).toBe(false);
    expect(media.play).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(media);
    behavior.detach(element, {}, 'unload');
    expect(region.hasAttribute('inert')).toBe(true);
    expect(placeholder.hidden).toBe(true);
  });

  it('activates the first slotted player in document order', () => {
    const { element, region, media, play } = setup(
      { video__type: 'embed', video__sources: [] },
      '<div><iframe src="/provider?captions=1" title="Film"></iframe><video controls></video></div>',
    );
    behavior.attach(element);
    play.focus();
    play.click();

    expect(region.hasAttribute('inert')).toBe(false);
    expect(media.getAttribute('allow')).toBe('autoplay');
    expect(new URL(media.src).searchParams.get('autoplay')).toBe('1');
    expect(document.activeElement).toBe(media);
    behavior.detach(element, {}, 'unload');
    expect(media.getAttribute('src')).toBe('/provider?captions=1');
    expect(media.hasAttribute('allow')).toBe(false);
  });

  it('leaves a consent widget without a player available', () => {
    const { element, region, media, placeholder } = setup(
      { video__type: 'embed', video__sources: [] },
      '<button type="button">Allow video provider</button>',
    );
    behavior.attach(element);

    expect(media).toBeNull();
    expect(placeholder.hidden).toBe(true);
    expect(region.hasAttribute('inert')).toBe(false);
    const consent = region.querySelector('button');
    consent.focus();
    expect(document.activeElement).toBe(consent);
    behavior.detach(element, {}, 'unload');
    expect(once.filter('emulsify-video', element)).toEqual([]);
  });

  it('enables autoplay and focuses a provider even when its document is inaccessible', () => {
    const { element, media, play } = setup({
      video__type: 'embed',
      video__embed_url: 'https://example.com/film?captions=1#chapter',
    });
    jest.spyOn(media, 'contentDocument', 'get').mockImplementation(() => {
      throw new DOMException('', 'SecurityError');
    });
    media.setAttribute('allow', 'fullscreen');
    behavior.attach(element);
    play.focus();

    play.click();

    expect(media.getAttribute('allow')).toBe('fullscreen; autoplay');
    expect(media.src).toBe(
      'https://example.com/film?captions=1&autoplay=1#chapter',
    );
    expect(document.activeElement).toBe(media);
    expect(play.disabled).toBe(true);
    behavior.detach(element, {}, 'unload');
    expect(media.getAttribute('allow')).toBe('fullscreen');
    expect(media.src).toBe('https://example.com/film?captions=1#chapter');
  });

  it('restarts and focuses the provider inside a same-origin wrapper', () => {
    const { element, media, play } = setup({
      video__type: 'embed',
      video__embed_url: '/embeds/preview',
    });
    const wrapperDocument = media.contentDocument;
    wrapperDocument.open();
    wrapperDocument.write(
      '<iframe src="/provider?quality=hd" allow="fullscreen"></iframe>',
    );
    wrapperDocument.close();
    const provider = wrapperDocument.querySelector('iframe');
    const focus = jest.spyOn(provider, 'focus');
    behavior.attach(element);
    play.focus();

    play.click();

    expect(media.getAttribute('src')).toBe('/embeds/preview');
    expect(media.getAttribute('allow')).toBe('autoplay');
    expect(provider.getAttribute('allow')).toBe('fullscreen; autoplay');
    expect(new URL(provider.src).searchParams.get('quality')).toBe('hd');
    expect(new URL(provider.src).searchParams.get('autoplay')).toBe('1');
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(document.activeElement).toBe(media);

    behavior.detach(element, {}, 'unload');
    expect(media.hasAttribute('allow')).toBe(false);
    expect(provider.getAttribute('src')).toBe('/provider?quality=hd');
    expect(provider.getAttribute('allow')).toBe('fullscreen');
  });

  it('binds the background toggle once and keeps the play or pause label in sync', () => {
    reduceMotion = true;
    const { element, media, toggle } = setup({ video__autoplay: true });
    behavior.attach(element);
    behavior.attach(document);
    expect(toggle.hidden).toBe(false);
    expect(toggle.textContent).toBe('Play video');
    toggle.click();
    expect(media.play).toHaveBeenCalledTimes(1);
    expect(toggle.textContent).toBe('Pause video');
    toggle.click();
    expect(media.pause).toHaveBeenCalledTimes(1);
    expect(toggle.textContent).toBe('Play video');
  });

  it('starts muted background playback only when motion is allowed', () => {
    reduceMotion = true;
    const reduced = setup({ video__autoplay: true });
    behavior.attach(document);
    expect(reduced.media.play).not.toHaveBeenCalled();
    behavior.detach(reduced.element, {}, 'unload');

    reduceMotion = false;
    const enabled = setup({ video__autoplay: true });
    behavior.attach(document);
    expect(enabled.media.hasAttribute('muted')).toBe(true);
    expect(enabled.media.hasAttribute('autoplay')).toBe(false);
    expect(enabled.media.play).toHaveBeenCalledTimes(1);
  });

  it.each([true, false])(
    'only suppresses autoplay for hidden covers in forced colors (cover: %s)',
    (cover) => {
      forcedColors.matches = true;
      const { element, media } = setup({
        video__autoplay: true,
        video__decorative: true,
        video__attributes: cover ? { 'data-video-cover': 'true' } : {},
      });
      behavior.attach(element);
      expect(media.paused).toBe(cover);
    },
  );

  it('stops a manually played cover when forced colors hide it, even with reduced motion', () => {
    reduceMotion = true;
    const { element, media, toggle } = setup({
      video__autoplay: true,
      video__decorative: true,
      video__attributes: { 'data-video-cover': 'true' },
    });
    behavior.attach(element);
    toggle.click();
    expect(media.paused).toBe(false);
    const change = new Event('change');
    change.matches = true;
    forcedColors.dispatchEvent(change);
    expect(media.paused).toBe(true);
    expect(toggle.textContent).toBe('Play video');
    behavior.detach(element, {}, 'unload');
    forcedColors.dispatchEvent(change);
    expect(media.pause).toHaveBeenCalledTimes(1);
  });

  it('mutes slotted background video before playback and restores its settings on unload', () => {
    const { element, media, toggle } = setup(
      { video__autoplay: true, video__decorative: true, video__sources: [] },
      '<video aria-hidden="false" controls></video>',
    );
    expect(media.muted).toBe(false);
    const mutedAtPlay = jest.fn(() => media.muted);
    media.addEventListener('play', mutedAtPlay);

    behavior.attach(element);

    expect(media.play).toHaveBeenCalledTimes(1);
    expect(mutedAtPlay).toHaveReturnedWith(true);
    expect(media.controls).toBe(false);
    expect(media.getAttribute('aria-hidden')).toBe('true');
    behavior.detach(element, {}, 'unload');
    expect(toggle.hidden).toBe(true);
    expect(media.pause).toHaveBeenCalledTimes(1);
    expect(media.muted).toBe(false);
    expect(media.controls).toBe(true);
    expect(media.getAttribute('aria-hidden')).toBe('false');
  });

  it('pauses decorative playback when the motion preference changes', () => {
    const { element, media, toggle } = setup({
      video__autoplay: true,
      video__decorative: true,
    });
    expect(media.controls).toBe(true);
    expect(media.hasAttribute('aria-hidden')).toBe(false);
    behavior.attach(element);
    expect(media.controls).toBe(false);
    expect(media.getAttribute('aria-hidden')).toBe('true');
    expect(toggle.hidden).toBe(false);
    expect(toggle.textContent).toBe('Pause video');

    const change = new Event('change');
    change.matches = true;
    motion.dispatchEvent(change);
    expect(media.pause).toHaveBeenCalledTimes(1);
    expect(toggle.textContent).toBe('Play video');

    behavior.detach(element, {}, 'unload');
    expect(media.controls).toBe(true);
    expect(media.hasAttribute('aria-hidden')).toBe(false);
  });

  it('exposes the native playback controls when decorative autoplay is blocked', async () => {
    const { element, media, toggle } = setup({
      video__autoplay: true,
      video__decorative: true,
    });
    media.play.mockRejectedValue(new DOMException('', 'NotAllowedError'));
    behavior.attach(element);
    await Promise.resolve();

    expect(media.controls).toBe(true);
    expect(media.hasAttribute('aria-hidden')).toBe(false);
    expect(toggle.textContent).toBe('Play video');
  });
});
