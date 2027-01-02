/**
 * @file Verifies Text rendering and supported inputs.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const wholeTemplate = loadTemplate('emulsify-ui-kit:text');
const elementTemplate = loadTemplate('@components/text/_text.twig');

function renderText(template, props) {
  document.body.innerHTML = template.render(props);
  return document.body.firstElementChild;
}

test('renders the complete formatted value with shared container props', () => {
  const section = renderText(wholeTemplate, {
    text__content: '<h2>Opening hours</h2><p>Saturday and Sunday.</p>',
    text__width: 'wide',
    text__colorway: 'cast-iron',
    text__colorway__variation: 'dark',
    text__spacing: 'two',
    text__id: 'hours',
    text__show_background: true,
    text__container__modifiers: ['quiet'],
    text__blockname: 'workshop',
    text__attributes: { 'data-purpose': 'hours' },
  });

  expect(section.id).toBe('section-hours');
  expect(section.classList.contains('container--quiet')).toBe(true);
  expect(section.dataset).toMatchObject({
    componentWidth: 'wide',
    componentColorway: 'cast-iron dark',
    componentSpacing: 'two',
    componentBg: 'true',
  });
  const text = section.querySelector('.text.workshop__text');
  expect(section.dataset.purpose).toBe('hours');
  expect(text.hasAttribute('data-purpose')).toBe(false);
  expect(text.querySelector('h2').textContent).toBe('Opening hours');
  expect(text.querySelector('p').textContent).toBe('Saturday and Sunday.');
});

test('renders a formatted slot without a duplicate wrapper', () => {
  const section = renderText(wholeTemplate, {
    text__formatted_content: '<p>This comes from a slot.</p>',
    text__content: '<p>This is the fallback.</p>',
  });

  expect(section.querySelectorAll('.text')).toHaveLength(1);
  expect(section.querySelector('.text').textContent.trim()).toBe(
    'This comes from a slot.',
  );
});

test.each([
  [undefined, 'P'],
  ['script', 'P'],
  ['div', 'DIV'],
  ['span', 'SPAN'],
])('renders a safe single element for %s', (element, tagName) => {
  const text = renderText(elementTemplate, {
    text__element: element,
    text__content: 'An inline description',
    text__base_class: 'description',
    text__blockname: 'card',
    text__attributes: { id: 'item-description' },
  });

  expect(text.tagName).toBe(tagName);
  expect(text.classList.contains('card__description')).toBe(true);
  expect(text.id).toBe('item-description');
  expect(text.textContent).toBe('An inline description');
});
