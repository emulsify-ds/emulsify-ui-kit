/**
 * @file Verifies List rendering and supported inputs.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { compileTemplate, loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:list');

function renderList(props = {}) {
  document.body.innerHTML = template.render(props);
  return document.body.firstElementChild;
}

test('uses a native ordered list for meaningful sequences and nests children in the parent item', () => {
  const list = renderList({
    list__type: 'ol',
    list__items: [
      {
        content: 'Parent item',
        children: { type: 'ul', items: ['Child item'] },
        attributes: { id: 'parent-item' },
      },
      'Next item',
    ],
  });

  expect(list.tagName).toBe('OL');
  expect(list.hasAttribute('role')).toBe(false);
  expect(
    list.querySelector(':scope > #parent-item > ul > li').textContent.trim(),
  ).toBe('Child item');
  expect(list.querySelector(':scope > li:last-child').textContent.trim()).toBe(
    'Next item',
  );
});

test('isolates a nested list from the parent block and caller classes', () => {
  const list = renderList({
    list__blockname: 'preview',
    list__additional_classes: ['example'],
    list__attributes: { id: 'outer' },
    list__items: [{ content: 'Parent', children: { items: ['Child'] } }],
  });

  expect(list.dataset.listStyle).toBe('plain');
  expect(list.classList.contains('preview__list')).toBe(true);
  expect(list.classList.contains('example')).toBe(true);
  const child = list.querySelector('li > ul');
  expect(child.dataset.listStyle).toBe('default');
  expect(child.hasAttribute('role')).toBe(false);
  expect(child.hasAttribute('id')).toBe(false);
  expect(child.className).toBe('list');
});

test.each(['inline', 'plain'])(
  'keeps list semantics in the marker-free %s variant',
  (variant) => {
    const list = renderList({
      list__items: ['First item'],
      list__modifiers: [variant],
    });

    expect(list.tagName).toBe('UL');
    expect(list.getAttribute('role')).toBe('list');
    expect(list.dataset.listStyle).toBe(variant);
  },
);

test('uses a shared icon, supports meaningful item overrides, and keeps list semantics', () => {
  const list = renderList({
    list__icon: 'check',
    list__icon_status: 'success',
    list__items: [
      'Admission is included',
      {
        content: 'Register before the first visit',
        icon: 'circle-info',
        icon_label: 'Reservation required',
      },
    ],
  });

  expect(list.tagName).toBe('UL');
  expect(list.getAttribute('role')).toBe('list');
  expect(list.dataset.listStyle).toBe('icon');
  expect(list.dataset.listIconStatus).toBe('success');
  const [shared, override] = list.querySelectorAll('svg');
  expect(shared.getAttribute('aria-hidden')).toBe('true');
  expect(override.getAttribute('role')).toBe('img');
  expect(override.getAttribute('aria-label')).toBe('Reservation required');
  expect(override.querySelector('path').getAttribute('d')).not.toBe(
    shared.querySelector('path').getAttribute('d'),
  );
  expect(override.nextElementSibling.textContent).toBe(
    'Register before the first visit',
  );
});

test('allows a nested unordered list to opt into its own icons and leaves ordered markers available', () => {
  const list = renderList({
    list__type: 'ol',
    list__icon: 'check',
    list__items: [
      {
        content: 'Plan a visit',
        icon: 'circle-info',
        children: {
          type: 'ul',
          items: [
            { content: 'Meet at the main entrance', icon: 'location' },
            'Bring your reservation details',
          ],
        },
      },
    ],
  });

  expect(list.dataset.listStyle).toBe('default');
  expect(list.querySelector(':scope > li > svg')).toBeNull();
  const nested = list.querySelector(':scope > li > ul');
  expect(nested.getAttribute('role')).toBe('list');
  expect(nested.dataset.listStyle).toBe('icon');
  expect(nested.dataset.listIconStatus).toBe('neutral');
  expect(nested.querySelectorAll('svg')).toHaveLength(1);
});

test('falls back to an unordered list and renders slot content without item data', () => {
  const list = renderList({
    list__type: 'div',
    list__content: '<li>Composed item</li>',
    list__blockname: 'preview',
    list__additional_classes: ['example'],
    list__attributes: { 'aria-label': 'Items' },
  });

  expect(list.tagName).toBe('UL');
  expect(list.querySelector('li').textContent).toBe('Composed item');
  expect(list.classList.contains('preview__list')).toBe(true);
  expect(list.classList.contains('list')).toBe(true);
  expect(list.classList.contains('example')).toBe(true);
  expect(list.dataset.listStyle).toBe('plain');
  expect(list.getAttribute('aria-label')).toBe('Items');
});

test('keeps an overridden item block in an embedded list without sample data', () => {
  const template = compileTemplate(`{% embed 'emulsify-ui-kit:list' %}
      {% block list__content %}<li>Embedded item</li>{% endblock %}
    {% endembed %}`);
  document.body.innerHTML = template.render({});

  expect(document.querySelector('ul > li').textContent).toBe('Embedded item');
});

test('omits an empty list', () => {
  expect(renderList({ list__items: null })).toBeNull();
});
