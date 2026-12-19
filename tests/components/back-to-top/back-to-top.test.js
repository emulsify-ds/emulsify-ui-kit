/**
 * @file Verifies Back to Top renders a native, named fragment link.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:back-to-top');

function render(props = {}) {
  document.body.innerHTML = template.render(props);
  return document.body.firstElementChild;
}

test('renders a labelled link and a decorative arrow', () => {
  const link = render();
  expect(link.tagName).toBe('A');
  expect(link.getAttribute('href')).toBe('#top');
  expect(link.getAttribute('target')).toBe('_self');
  expect(link.textContent.trim()).toBe('Back to top');
  expect(link.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  expect(link.hasAttribute('data-back-to-top-visible')).toBe(false);
});

test('preserves caller attributes and exposes the custom label and fragment', () => {
  const link = render({
    back_to_top__label: 'Return to page start',
    back_to_top__target: 'début',
    back_to_top__base_class: 'return',
    back_to_top__attributes: {
      id: 'example-component',
      class: 'contextual-region',
      'data-example': 'value',
      href: '/other-page',
      target: 'preview',
    },
  });
  expect(link.id).toBe('example-component');
  expect(link.dataset.example).toBe('value');
  expect([...link.classList]).toEqual([
    'return',
    'contextual-region',
    'js-back-to-top',
  ]);
  expect(link.getAttribute('href')).toBe('#d%C3%A9but');
  expect(link.getAttribute('target')).toBe('preview');
  expect(link.textContent.trim()).toBe('Return to page start');
});

test.each(['#other', 'two words', '   '])(
  'uses the default fragment when the target is %j',
  (target) => {
    const link = render({ back_to_top__target: target });
    expect(link.getAttribute('href')).toBe('#top');
  },
);
