/**
 * @file Verifies Image rendering and supported inputs.
 */

import { readFileSync } from 'node:fs';

import { load } from 'js-yaml';

import { createTwigTestRenderer } from '../../helpers/twig.js';
import { createPropChecks } from '../../markup/props.js';

const { compileTemplate, loadTemplate } = createTwigTestRenderer();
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

it.each([
  ['high', 'high', 'eager'],
  ['low', 'low', 'lazy'],
  ['auto', null, 'lazy'],
  [null, null, 'lazy'],
])(
  'renders priority %s with the expected loading behavior',
  (priority, attribute, loading) => {
    const element = render({
      image__fetchpriority: priority,
      image__loading: 'lazy',
    });

    expect(element.getAttribute('fetchpriority')).toBe(attribute);
    expect(element.getAttribute('loading')).toBe(loading);
  },
);

it('provides one picture fallback for art direction', () => {
  const element = render({
    image__sources: [{ media: '(max-width: 40rem)', srcset: '/crop.png' }],
    image__fetchpriority: 'high',
  });
  expect(element.tagName).toBe('PICTURE');
  expect(element.querySelector('source').getAttribute('srcset')).toBe(
    '/crop.png',
  );
  expect(element.querySelector('img').getAttribute('src')).toBe('/camera.png');
  expect(element.querySelector('img').getAttribute('fetchpriority')).toBe(
    'high',
  );
  expect(element.querySelector('source').hasAttribute('fetchpriority')).toBe(
    false,
  );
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

it.each([
  ['DIV', {}],
  ['A', { image__url: '/events' }],
  ['FIGURE', { image__caption: 'Photo caption' }],
])('uses rendered media with a %s root', (tag, props) => {
  document.body.innerHTML = image.render({
    ...props,
    image__attributes: { id: 'camera' },
    image__media_content:
      '<picture><source srcset="/crop.png"><img src="/cms-camera.png" alt="Camera"></picture>',
  });
  const element = document.body.firstElementChild;

  expect(element.tagName).toBe(tag);
  expect(element.id).toBe('camera');
  expect(element.querySelectorAll('img')).toHaveLength(1);
  expect(element.querySelector('picture > img').getAttribute('src')).toBe(
    '/cms-camera.png',
  );
  if (tag === 'DIV')
    expect(element.classList.contains('image__media')).toBe(true);
});

it.each([
  ['image__caption', 'image__caption_content', 'image__show_caption'],
  ['image__credit', 'image__credit_content', 'image__show_credit'],
])('uses rendered %s in place of the default span', (field, slot, flag) => {
  const content = { [slot]: '<em>Rendered note</em>' };
  const fallback = { [field]: 'Plain note' };

  expect(render(content).querySelector('figcaption > em').textContent).toBe(
    'Rendered note',
  );
  const figure = render({ ...content, ...fallback });
  expect(figure.querySelector('figcaption > em').textContent).toBe(
    'Rendered note',
  );
  expect(figure.querySelector('figcaption').textContent).not.toContain(
    'Plain note',
  );
  expect(render({ ...content, ...fallback, [flag]: false }).tagName).toBe(
    'IMG',
  );
});

it('filters invalid raw image and link URLs in the generated markup', () => {
  expect(render({ image__src: 'ftp://example.test/image.png' })).toBeNull();
  const element = render({ image__url: 'ftp://example.test/image.png' });
  expect(element.tagName).toBe('IMG');
  expect(element.getAttribute('src')).toBe(args.image__src);
});

it('uses blocks from an isolated Image embed', () => {
  const template = compileTemplate(`
    {% embed 'emulsify-ui-kit:image' with { image__show_credit: false } only %}
      {% block image__media_content %}<img alt="Camera" src="/custom.png">{% endblock %}
      {% block image__caption_content %}<strong>Camera caption</strong>{% endblock %}
      {% block image__credit_content %}<em>Hidden credit</em>{% endblock %}
    {% endembed %}
  `);
  document.body.innerHTML = template.render({});

  const figure = document.body.firstElementChild;
  expect(figure.tagName).toBe('FIGURE');
  expect(figure.querySelector('img').getAttribute('src')).toBe('/custom.png');
  expect(figure.querySelector('figcaption > strong').textContent).toBe(
    'Camera caption',
  );
  expect(figure.querySelector('figcaption > em')).toBeNull();
});

it('escapes plain caption and credit text', () => {
  const element = render({
    image__caption: '<em>Caption</em>',
    image__credit: '<strong>Credit</strong>',
  });

  expect(element.querySelector('figcaption em, figcaption strong')).toBeNull();
  expect(element.querySelector('.image__caption-text').textContent).toBe(
    '<em>Caption</em>',
  );
  expect(element.querySelector('.image__credit').textContent).toBe(
    '<strong>Credit</strong>',
  );
});

it('allows slot-only input and requires alt for a raw image source', () => {
  const path = 'src/components/image/image.component.yml';
  const schema = load(
    readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8'),
  );
  const { include } = createPropChecks([[path, schema.props]]);
  const check = (context) =>
    include({ parent: 'test', component: 'image', context });

  expect(
    check({ image__media_content: '<img src="/camera.png" alt="Camera">' }),
  ).toBeNull();
  expect(check(args)).toBeNull();

  const empty = { image__src: null, image__alt: null };
  expect(check(empty)).toBeNull();
  expect(render(empty)).toBeNull();
  expect(check({ image__src: null })).toBeNull();
  expect(check({ image__alt: ' ' })).toBeNull();
  expect(check({ image__src: null, image__alt: ' ' })).toBeNull();

  expect(
    check({
      image__src: '/camera.png',
      image__alt: null,
      image__decorative: true,
    }),
  ).toBeNull();
  expect(
    check({ image__src: '/camera.png', image__decorative: true }),
  ).toBeNull();
  expect(check({ image__src: '/camera.png' })).toMatch(
    /must have required property 'image__alt'/,
  );
  expect(check({ ...args, image__alt: null })).toMatch(/must be string/);
  expect(check({ ...args, image__src: '' })).toMatch(
    /must NOT have fewer than 1 characters/,
  );
  expect(check({ image__src: '/camera.png', image__alt: ' ' })).toMatch(
    /must match pattern/,
  );
});
