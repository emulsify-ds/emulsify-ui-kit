/**
 * @file Verifies Image rendering and supported inputs.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const image = loadTemplate('emulsify-ui-kit:image');

const args = {
  image__src: '/camera.png',
  image__alt: 'Camera on a tripod',
};

function render(props) {
  document.body.innerHTML = image.render({ ...args, ...props });
  return document.body.firstElementChild;
}

it('renders responsive and intrinsic attributes on the fallback image', () => {
  const element = render({
    image__srcset: '/camera-small.png 320w, /camera.png 847w',
    image__sizes: '100vw',
    image__width: 847,
    image__height: 451,
    image__blockname: 'card',
  });

  expect(element.tagName).toBe('IMG');
  expect(element.classList.contains('card__image')).toBe(true);
  expect(element.getAttribute('alt')).toBe(args.image__alt);
  expect(element.getAttribute('sizes')).toBe('100vw');
  expect(element.getAttribute('srcset')).toContain('847w');
  expect(element.getAttribute('width')).toBe('847');
  expect(element.getAttribute('height')).toBe('451');
});

it('requires meaningful alt text unless the image is decorative', () => {
  expect(render({ image__alt: '  ' })).toBeNull();
  const element = render({
    image__alt: '',
    image__decorative: true,
    image__url: '/events',
  });
  expect(element.tagName).toBe('IMG');
  expect(element.getAttribute('alt')).toBe('');
});

it('provides one picture fallback for art direction', () => {
  const element = render({
    image__sources: [{ media: '(max-width: 40rem)', srcset: '/crop.png' }],
  });
  expect(element.tagName).toBe('PICTURE');
  expect(element.querySelector('source').getAttribute('srcset')).toBe(
    '/crop.png',
  );
  expect(element.querySelector('img').getAttribute('src')).toBe('/camera.png');
});

it.each([
  ['image__caption', '.image__caption-text'],
  ['image__credit', '.image__credit'],
])('creates a figure by default when %s has text', (field, selector) => {
  const element = render({ [field]: 'A visible note' });
  expect(element.tagName).toBe('FIGURE');
  expect(
    element.querySelector(`figcaption > span${selector}`).textContent,
  ).toBe('A visible note');
});

it.each([
  ['image__show_caption', 'Photo caption', 'Photo credit'],
  ['image__show_credit', 'Photo credit', 'Photo caption'],
])(
  'keeps a figure for the visible note when %s is false',
  (flag, hiddenNote, visibleNote) => {
    const element = render({
      image__caption: 'Photo caption',
      image__credit: 'Photo credit',
      [flag]: false,
    });

    expect(element.tagName).toBe('FIGURE');
    const figcaption = element.querySelector('figcaption');
    expect(figcaption.textContent).not.toContain(hiddenNote);
    expect(figcaption.textContent.trim()).toBe(visibleNote);
  },
);

it('renders an image with its attributes when both notes are hidden', () => {
  const element = render({
    image__show_caption: false,
    image__caption: 'Photo caption',
    image__show_credit: false,
    image__credit: 'Photo credit',
    image__attributes: { id: 'camera' },
  });

  expect(element.tagName).toBe('IMG');
  expect(element.id).toBe('camera');
});

it('renders an image alone when enabled notes are blank', () => {
  const element = render({
    image__show_caption: true,
    image__caption: '  ',
    image__show_credit: true,
    image__credit: '',
  });

  expect(element.tagName).toBe('IMG');
});

it('renders a linked image without a figure when there is no visible note', () => {
  expect(render({ image__url: '/events' }).tagName).toBe('A');
});
