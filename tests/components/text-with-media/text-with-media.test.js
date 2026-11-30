/**
 * @file Verifies Text with Media rendering and supported inputs.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:text-with-media');

function render(props) {
  document.body.innerHTML = template.render({
    text_with_media__heading: 'Film an interview',
    text_with_media__text: '<p>Practice with a camera.</p>',
    text_with_media__image__src: '/camera.png',
    text_with_media__image__alt: 'Video camera on a tripod',
    ...props,
  });
  return document.body.firstElementChild;
}

test.each(['left', 'right'])(
  'keeps the copy before the media with %s placement',
  (alignment) => {
    const section = render({
      text_with_media__media_alignment: alignment,
      text_with_media__focus: 'media',
      text_with_media__heading_level: 3,
      text_with_media__image__caption: 'A location shoot',
    });
    const component = section.querySelector('.text-with-media');
    const [copy, media] = component.children;

    expect(component.dataset).toMatchObject({
      mediaAlignment: alignment,
      componentFocus: 'media',
    });
    expect(copy.querySelector('h3').textContent).toBe('Film an interview');
    expect(copy.querySelector('p').textContent).toBe('Practice with a camera.');
    expect(media.querySelector('img').alt).toBe('Video camera on a tripod');
    expect(media.querySelector('figcaption').textContent.trim()).toBe(
      'A location shoot',
    );
  },
);

test('forwards section settings and renders up to two links', () => {
  const section = render({
    text_with_media__width: 'wide',
    text_with_media__theme: 'default',
    text_with_media__theme__variation: 'dark',
    text_with_media__bg_color: true,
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
    componentTheme: 'default dark',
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

test('renders composed media in place of the image', () => {
  const section = render({
    text_with_media__media_content:
      '<video controls src="/interview.mp4"></video>',
  });

  expect(section.querySelector('.text-with-media__media video').controls).toBe(
    true,
  );
  expect(section.querySelector('img')).toBeNull();
});

test('omits the media wrapper when the image has no alternative text', () => {
  const section = render({ text_with_media__image__alt: '' });

  expect(section.querySelector('.text-with-media__media')).toBeNull();
});
