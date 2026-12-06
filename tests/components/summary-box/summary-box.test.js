/**
 * @file Verifies Summary Box region naming and rich-text and slot markup.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:summary-box');
const tags = loadTemplate('emulsify-ui-kit:tags');

test('names the region with its heading and keeps caller attributes on the region', () => {
  document.body.innerHTML = template.render({
    summary_box__heading: 'What to bring',
    summary_box__heading_level: 4,
    summary_box__id: 'borrow',
    summary_box__content: '<ul><li>A library card</li></ul>',
    summary_box__attributes: {
      class: 'contextual-region',
      'data-example': 'value',
    },
  });

  const section = document.querySelector('section#borrow.contextual-region');
  expect(section.dataset.example).toBe('value');
  const heading = section.querySelector('h4#borrow-heading');
  expect(heading.textContent).toBe('What to bring');
  expect(section.getAttribute('aria-labelledby')).toBe(heading.id);
  expect(section.hasAttribute('aria-label')).toBe(false);
  expect(section.querySelector('.summary-box__text li').textContent).toBe(
    'A library card',
  );
  expect(section.querySelector('.summary-box__body')).toBeNull();
});

test('uses the plain heading as the accessible name when there is no ID', () => {
  const heading = 'Bring your ID <if available>';
  document.body.innerHTML = template.render({
    summary_box__heading: heading,
  });

  const section = document.querySelector('section.summary-box');
  expect(section.getAttribute('aria-label')).toBe(heading);
  expect(section.hasAttribute('aria-labelledby')).toBe(false);
  expect(section.querySelector('h2').textContent).toBe(heading);
  expect(section.querySelector('if')).toBeNull();
});

test('renders Tags unchanged in a body separate from the rich-text wrapper', () => {
  const tagsMarkup = tags.render({
    tags__items: [{ title: 'Community' }, { title: 'Outdoors' }],
  });
  const standalone = document.createElement('div');
  standalone.innerHTML = tagsMarkup;
  document.body.innerHTML = template.render({
    summary_box__heading: 'Next steps',
    summary_box__content: '<p>Pick up your kit.</p>',
    summary_box__body_content: tagsMarkup,
    summary_box__attributes: { id: 'pickup' },
  });

  expect(
    document.querySelector('.summary-box').getAttribute('aria-labelledby'),
  ).toBe('pickup-heading');
  expect(document.querySelector('.summary-box__text').textContent.trim()).toBe(
    'Pick up your kit.',
  );
  expect(document.querySelector('.summary-box__text .tags')).toBeNull();
  expect(document.querySelector('.summary-box__body .tags').outerHTML).toBe(
    standalone.firstElementChild.outerHTML,
  );
});
