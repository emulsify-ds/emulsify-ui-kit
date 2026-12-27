/**
 * @file Verifies Tags rendering and supported inputs.
 */

import once from '../../../node_modules/@drupal/once/src/once.js';

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { jest } = import.meta;
const { compileTemplate, loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:tags');
const iconTemplate = loadTemplate('emulsify-ui-kit:icon');

function render(props) {
  document.body.innerHTML = template.render(props);
  return document.body.firstElementChild;
}

test('renders a list with static labels and accessible links', () => {
  const list = render({
    tags__items: [
      { title: 'Community' },
      { title: 'Outdoors', url: '/topics/outdoors', color: 'green' },
    ],
    tags__blockname: 'feature',
    tags__attributes: { 'aria-label': 'Topics', class: 'feature-topics' },
  });

  expect(list.tagName).toBe('UL');
  expect(list.getAttribute('role')).toBe('list');
  expect(list.getAttribute('aria-label')).toBe('Topics');
  expect([...list.classList]).toEqual(
    expect.arrayContaining(['tags', 'feature__tags', 'feature-topics']),
  );
  expect(list.children).toHaveLength(2);
  expect(list.querySelector('li > span').textContent).toBe('Community');
  const linkedTag = list.querySelector('li > a');
  expect(linkedTag.textContent).toBe('Outdoors');
  expect(linkedTag.getAttribute('href')).toBe('/topics/outdoors');
  expect(linkedTag.dataset.tagColor).toBe('green');
});

test.each([
  ['neutral', 'Pending', ''],
  ['info', 'Information', 'circle-info'],
  ['success', 'Complete', 'circle-check'],
  ['warning', 'Needs review', 'triangle-exclamation'],
  ['error', 'Failed', 'circle-exclamation'],
])(
  'renders %s tags with their visible label and shared icon',
  (status, title, iconName) => {
    const list = render({
      tags__items: [
        { title, status, color: 'green' },
        {
          title,
          status,
          color: 'teal',
          url: '/status',
          icon: iconName ? 'tag' : null,
        },
      ],
    });
    const tags = [...list.querySelectorAll('.tags__link')];
    expect(tags.map((tag) => tag.tagName)).toEqual(['SPAN', 'A']);
    expect(tags[1].getAttribute('href')).toBe('/status');
    for (const tag of tags) {
      expect(tag.dataset.tagStatus).toBe(status);
      expect(tag.dataset.tagColor).toBeUndefined();
      expect(tag.dataset.tagCustomColor).toBeUndefined();
      expect(tag.textContent.trim()).toBe(title);
      const icon = tag.querySelector('.tags__icon');
      if (iconName) {
        const expected = document.createElement('div');
        expected.innerHTML = iconTemplate.render({ icon__name: iconName });
        expect(icon).toBe(tag.firstElementChild);
        expect(icon.getAttribute('aria-hidden')).toBe('true');
        expect(icon.querySelector('path').getAttribute('d')).toBe(
          expected.querySelector('path').getAttribute('d'),
        );
      } else {
        expect(icon).toBeNull();
      }
    }
  },
);

test.each(['soft', 'outline', 'plain', 'unknown', null])(
  'renders %s appearance with a decorative leading icon',
  (appearance) => {
    const list = render({
      tags__appearance: appearance,
      tags__items: [
        { title: 'Family', icon: 'tag' },
        { title: 'News', url: '/news', icon: 'star-solid' },
      ],
    });
    expect(list.dataset.tagsAppearance).toBe(
      ['outline', 'plain'].includes(appearance) ? appearance : undefined,
    );
    for (const tag of list.querySelectorAll('.tags__link')) {
      expect(
        tag.firstElementChild.matches('svg.tags__icon[aria-hidden="true"]'),
      ).toBe(true);
    }
    expect(list.querySelector('a').textContent.trim()).toBe('News');
  },
);

test('keeps the color of a tag with an unsupported status', () => {
  const list = render({
    tags__items: [{ title: 'Outdoors', status: 'future', color: 'green' }],
  });

  const tag = list.querySelector('.tags__link');
  expect(tag.dataset.tagColor).toBe('green');
  expect(tag.dataset.tagStatus).toBeUndefined();
  expect(tag.querySelector('svg')).toBeNull();
});

test('renders highlight as a named color and lets a status override it', () => {
  const list = render({
    tags__items: [
      { title: 'Family', color: 'highlight' },
      { title: 'Confirmed', color: 'highlight', status: 'success' },
    ],
  });
  const [highlight, status] = list.querySelectorAll('.tags__link');
  expect(highlight.dataset.tagColor).toBe('highlight');
  expect(highlight.dataset.tagCustomColor).toBeUndefined();
  expect(status.dataset.tagStatus).toBe('success');
  expect(status.dataset.tagColor).toBeUndefined();
});

test('skips blank labels, escapes text, and renders unsupported URLs as static labels', () => {
  const list = render({
    tags__items: [
      { title: ' ' },
      { title: '<b>Literal label</b>', url: 'javascript:void(0)' },
    ],
  });

  expect(list.children).toHaveLength(1);
  expect(list.querySelector('li > span').textContent).toBe(
    '<b>Literal label</b>',
  );
  expect(list.querySelector('a, b')).toBeNull();
});

test('supports composed items and omits an empty list', () => {
  expect(render({ tags__items: [] })).toBeNull();
  expect(
    render({
      tags__items: [{ title: 'Default item' }],
      tags__items_content: '<li>Custom item</li>',
    }).textContent.trim(),
  ).toBe('Custom item');
});

test('renders removable filter links with a visible title and an accessible action', () => {
  const list = render({
    tags__style: 'removable',
    tags__items: [
      { title: 'Health', url: '?topic=education&sort=newest' },
      { title: 'Static' },
      { title: 'Unsafe', url: 'javascript:void(0)' },
      { title: 'Email', url: 'mailto:person@example.com' },
    ],
  });
  expect(list.dataset.tagsStyle).toBe('removable');
  expect(list.children).toHaveLength(1);

  const link = list.querySelector('a');
  const prefix = link.querySelector('.visually-hidden');
  expect(link.textContent.trim()).toBe('Remove filter: Health');
  expect(prefix.textContent.trim()).toBe('Remove filter: Health');
  expect(link.classList.contains('tags__remove')).toBe(true);
  expect(link.parentElement.matches('span.tags__link')).toBe(true);
  expect(link.previousSibling.textContent.trim()).toBe('Health');
  expect(link.getAttribute('href')).toBe('?topic=education&sort=newest');

  const icon = link.lastElementChild;
  const expected = document.createElement('div');
  expected.innerHTML = iconTemplate.render({ icon__name: 'xmark' });
  expect(icon.getAttribute('aria-hidden')).toBe('true');
  expect(icon.querySelector('path').getAttribute('d')).toBe(
    expected.querySelector('path').getAttribute('d'),
  );
});

test('allows a translated remove prefix and omits a list with no removable links', () => {
  const list = render({
    tags__style: 'removable',
    tags__remove_label: 'Retirer :',
    tags__items: [{ title: 'Santé', url: '/results' }],
  });
  expect(list.querySelector('a').textContent.trim()).toBe('Retirer : Santé');

  expect(
    render({
      tags__style: 'removable',
      tags__items: [{ title: 'Static' }, { title: ' ', url: '/results' }],
    }),
  ).toBeNull();
});

test('uses generated links in removable mode even when the item slot is supplied or overridden', () => {
  const props = {
    tags__style: 'removable',
    tags__items: [{ title: 'Health', url: '/results' }],
    tags__items_content: '<li>Static item</li>',
  };
  const list = render(props);
  expect(list.querySelector('li > span > a').textContent.trim()).toBe(
    'Remove filter: Health',
  );
  expect(list.children).toHaveLength(1);

  const composed = compileTemplate(`{% embed 'emulsify-ui-kit:tags' %}
    {% block tags__items_content %}<li>Embedded item</li>{% endblock %}
  {% endembed %}`);
  document.body.innerHTML = composed.render(props);
  expect(document.querySelectorAll('ul > li')).toHaveLength(1);
  expect(document.querySelector('ul > li > span > a').textContent.trim()).toBe(
    'Remove filter: Health',
  );
});

test('applies valid custom color accents once, including in an attached element context', async () => {
  const originalCSS = globalThis.CSS;
  globalThis.Drupal = { behaviors: {} };
  globalThis.once = once;
  globalThis.CSS = {
    supports: jest.fn(
      (property, value) => property === 'color' && value === 'teal',
    ),
  };

  try {
    await import('../../../src/components/tags/tags.js');
    const list = render({
      tags__items: [
        { title: 'Photography', color: 'teal' },
        { title: 'Invalid', color: 'not-a-color' },
        { title: 'Outdoors', color: 'green' },
      ],
    });
    const [custom, invalid, named] = list.querySelectorAll('.tags__link');

    const behavior = globalThis.Drupal.behaviors.emulsifyTags;
    behavior.attach(custom);
    behavior.attach(document);
    behavior.attach(list);

    expect(globalThis.CSS.supports).toHaveBeenCalledTimes(2);
    expect(custom.style.getPropertyValue('--tags-accent')).toBe('teal');
    expect(invalid.style.getPropertyValue('--tags-accent')).toBe('');
    expect(named.style.getPropertyValue('--tags-accent')).toBe('');
  } finally {
    globalThis.CSS = originalCSS;
    delete globalThis.Drupal;
    delete globalThis.once;
  }
});
