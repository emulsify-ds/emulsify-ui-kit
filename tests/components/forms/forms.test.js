/**
 * @file Verifies the Forms wrapper and its Kitchen Sink composition.
 */

import {
  mockStoryModules,
  renderToStaticMarkup,
} from '../../helpers/storybook.js';
import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate, templates } = createTwigTestRenderer();
const forms = loadTemplate('emulsify-ui-kit:forms');

mockStoryModules(templates);
const { default: kitchenSink } =
  await import('../../../src/components/forms/forms.stories.js');

function renderKitchenSink() {
  document.body.innerHTML = renderToStaticMarkup(
    kitchenSink.render({ ...kitchenSink.args }, { viewMode: 'story' }),
  );
  return document.querySelector('form');
}

test('keeps caller attributes on the native form', () => {
  document.body.innerHTML = forms({
    forms__attributes: { id: 'workshop', method: 'post', class: 'custom' },
    forms__additional_classes: ['form-layout'],
    forms__fields_content: '<input name="workshop-name">',
  });

  const form = document.querySelector('form');
  expect(document.querySelectorAll('form')).toHaveLength(1);
  expect(form.id).toBe('workshop');
  expect(form.method).toBe('post');
  expect([...form.classList].sort()).toEqual([
    'custom',
    'form-layout',
    'forms',
  ]);
  expect(form.elements['workshop-name']).toBeTruthy();
});

test('names a single native form and renders each input type', () => {
  const form = renderKitchenSink();
  expect(document.querySelectorAll('form')).toHaveLength(1);
  expect(form.method).toBe('post');
  const heading = document.getElementById(form.getAttribute('aria-labelledby'));
  expect(heading.tagName).toBe('H2');
  expect(heading.textContent).toBe('The Kitchen Sink Form');

  for (const type of [
    'text',
    'email',
    'password',
    'tel',
    'url',
    'search',
    'number',
    'date',
    'time',
    'datetime-local',
    'month',
    'week',
    'checkbox',
    'radio',
    'range',
    'color',
    'file',
  ]) {
    expect(form.querySelector(`input[type="${type}"]`)).not.toBeNull();
  }
  expect(form.querySelector('textarea').rows).toBe(4);
  expect(form.querySelector('select[multiple]')).not.toBeNull();
  expect(form.querySelector('select optgroup[label="Art"]')).not.toBeNull();
  expect(form.querySelector('select option[value=""]').textContent).toBe(
    'Choose a location',
  );
  expect(
    form.querySelector('input[type="checkbox"][switch][role="switch"]'),
  ).not.toBeNull();
  expect(
    form.querySelector('.form-item--tiles input[type="radio"]'),
  ).not.toBeNull();
  expect(form.querySelector('input[type="checkbox"]:disabled')).not.toBeNull();
  expect(form.querySelector('input[type="file"][multiple]').accept).toBe(
    'image/*',
  );
  expect(form.querySelector('input[type="range"]').max).toBe('10');
});

test('shows native and server states with associated text and the three action styles', () => {
  const form = renderKitchenSink();
  const { email, contact, reference } = form.elements;

  expect(email.autocomplete).toBe('email');
  expect(form.elements.password.autocomplete).toBe('new-password');
  expect(
    document.getElementById(email.getAttribute('aria-describedby')).textContent,
  ).toContain('confirmation');
  expect(contact.required).toBe(true);
  expect(contact.labels[0].textContent).toContain('(required)');
  expect(form.elements['registration-status'].disabled).toBe(true);
  expect(reference.readOnly).toBe(true);
  expect(form.elements.organization.placeholder).toContain('local library');
  expect(
    form.querySelector('button[type="submit"][data-cta-variant="primary"]'),
  ).not.toBeNull();
  expect(
    form.querySelector('button[type="reset"][data-cta-variant="secondary"]'),
  ).not.toBeNull();
  expect(
    form.querySelector('button[type="button"][data-cta-variant="link"]'),
  ).not.toBeNull();
});

test('previews the blocking errors and advisory warning with their own fields', () => {
  const form = renderKitchenSink();
  const code = form.elements['registration-code'];
  const email = form.elements['confirmation-email'];
  const reference = form.elements['reference-format'];
  const messageFor = (field) =>
    document.getElementById(field.getAttribute('aria-describedby'));

  expect(
    reference.closest('fieldset').querySelector('legend').textContent,
  ).toBe('Validation messages');
  expect(code.getAttribute('aria-invalid')).toBe('true');
  expect(messageFor(code).classList.contains('form-item--error-message')).toBe(
    true,
  );
  expect(messageFor(code).textContent).toContain('four-digit code');
  expect(email.getAttribute('aria-invalid')).toBe('true');
  expect(messageFor(email).classList.contains('form-item--error-message')).toBe(
    true,
  );
  expect(messageFor(email).textContent).toContain('full domain');
  expect(reference.hasAttribute('aria-invalid')).toBe(false);
  expect(reference.validity.valid).toBe(true);
  expect(
    messageFor(reference).classList.contains('form-item--warning-message'),
  ).toBe(true);
  expect(messageFor(reference).textContent).toContain('Format warning');
});
