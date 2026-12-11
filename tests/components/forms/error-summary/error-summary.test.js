/**
 * @file Verifies Error Summary rendering and caller attributes.
 */

import { createTwigTestRenderer } from '../../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:error-summary');

test('renders a named error summary with native fragment links', () => {
  document.body.innerHTML = template.render({
    error_summary__id: 'form-errors',
    error_summary__items: [
      { message: 'Enter your email address.', target: 'email' },
      { message: 'Choose a session.', target: 'session' },
    ],
  });

  const summary = document.querySelector('section.js-error-summary');
  expect(summary.id).toBe('form-errors');
  expect(summary.tabIndex).toBe(-1);
  expect(summary.dataset.errorSummaryFocus).toBe('true');
  expect(summary.getAttribute('aria-labelledby')).toBe('form-errors-heading');
  expect(summary.querySelector('h2#form-errors-heading').textContent).toBe(
    'There is a problem',
  );
  expect(summary.querySelector('svg').getAttribute('aria-hidden')).toBe('true');
  expect(summary.querySelector('[role="alert"]')).toBeNull();
  expect(summary.getAttribute('role')).toBeNull();
  const links = [...summary.querySelectorAll('ul li a.js-error-summary__link')];
  expect(
    links.map((link) => [link.getAttribute('href'), link.textContent]),
  ).toEqual([
    ['#email', 'Enter your email address.'],
    ['#session', 'Choose a session.'],
  ]);
});

test('preserves caller attributes and static hooks when disabling focus', () => {
  document.body.innerHTML = template.render({
    error_summary__heading: 'Review your answers',
    error_summary__heading_level: 3,
    error_summary__text: 'Select a field to correct it.',
    error_summary__autofocus: false,
    error_summary__items: [{ message: 'Choose a session.', target: 'session' }],
    error_summary__base_class: 'validation',
    error_summary__blockname: 'application',
    error_summary__attributes: {
      id: 'example-component',
      class: 'contextual-region',
      'data-example': 'value',
    },
  });

  const element = document.body.firstElementChild;
  expect(element.id).toBe('example-component');
  expect(element.dataset.example).toBe('value');
  expect([...element.classList]).toEqual(
    expect.arrayContaining([
      'contextual-region',
      'application__validation',
      'validation',
      'js-error-summary',
    ]),
  );
  expect(element.dataset.errorSummaryFocus).toBe('false');
  expect(element.querySelector('h3').textContent).toBe('Review your answers');
  expect(element.querySelector('p').textContent).toBe(
    'Select a field to correct it.',
  );
  expect(
    element
      .querySelector('.js-error-summary__link')
      .classList.contains('validation__link'),
  ).toBe(true);
});

test('escapes plain text and encodes fragment IDs', () => {
  document.body.innerHTML = template.render({
    error_summary__heading: 'Check <your> answers',
    error_summary__text: 'Check the <em>fields</em> below.',
    error_summary__items: [
      { message: 'Choose <a> session.', target: 'visit[session]' },
    ],
  });

  const summary = document.querySelector('section');
  expect(summary.getAttribute('aria-label')).toBe('Check <your> answers');
  expect(summary.querySelector('h2').textContent).toBe('Check <your> answers');
  expect(summary.querySelector('p').textContent).toBe(
    'Check the <em>fields</em> below.',
  );
  const link = summary.querySelector('li a');
  expect(link.getAttribute('href')).toBe('#visit%5Bsession%5D');
  expect(link.textContent).toBe('Choose <a> session.');
});

test('omits the summary when there are no validation messages', () => {
  expect(template.render({ error_summary__items: [] }).trim()).toBe('');
});
