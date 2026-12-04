/**
 * @file Tests the native markup and accessibility of Form Input.
 */

import { createTwigTestRenderer } from '../../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const formInput = loadTemplate('emulsify-ui-kit:form-input');

function render(props) {
  const template = document.createElement('template');
  template.innerHTML = formInput({
    form_input__label: 'Field label',
    ...props,
  });
  return template.content.firstElementChild;
}

function descriptionText(root, control) {
  return control
    .getAttribute('aria-describedby')
    .split(' ')
    .map((id) => root.querySelector(`[id="${id}"]`).textContent.trim());
}

test('names a field and connects its state, help, and error to the control', () => {
  const field = render({
    form_input__type: 'email',
    form_input__label: 'Email address',
    form_input__name: 'address',
    form_input__required: true,
    form_input__show_label: false,
    form_input__autocomplete: 'email',
    form_input__placeholder: 'reader@example.com',
    form_input__help: 'Used for confirmation.',
    form_input__error: 'Enter a complete email address.',
  });
  const input = field.querySelector('input');

  expect(input.type).toBe('email');
  expect(input.name).toBe('address');
  expect(input.id).toBe('address');
  expect(input.required).toBe(true);
  expect(input.autocomplete).toBe('email');
  expect(input.placeholder).toBe('reader@example.com');
  expect(input.labels[0].textContent).toBe('Email address (required)');
  expect(input.labels[0].classList.contains('visually-hidden')).toBe(true);
  expect(input.getAttribute('aria-invalid')).toBe('true');
  expect(descriptionText(field, input)).toEqual([
    'Used for confirmation.',
    'Enter a complete email address.',
  ]);
});

test('adds decorative icons to semantic text fields and leaves other controls unchanged', () => {
  for (const type of ['email', 'password', 'tel', 'url', 'search', 'number']) {
    const field = render({ form_input__type: type });
    const frame = field.querySelector('.form-input__control');
    const icon = frame.querySelector('svg.icon');

    expect(icon.querySelector('path')).not.toBeNull();
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(icon.getAttribute('focusable')).toBe('false');
    expect(frame.getAttribute('dir')).toBe(type === 'tel' ? 'ltr' : null);
    expect(field.querySelector('input').labels[0].textContent).toBe(
      'Field label',
    );
  }
  for (const type of ['text', 'date', 'time', 'textarea']) {
    expect(
      render({ form_input__type: type }).querySelector('.form-input__control'),
    ).toBeNull();
  }
});

test('renders a checkbox and switch with native state and the label after the control', () => {
  for (const type of ['checkbox', 'switch']) {
    const field = render({
      form_input__type: type,
      form_input__value: true,
      form_input__disabled: true,
    });
    const input = field.querySelector('input');
    expect(input.type).toBe('checkbox');
    expect(input.checked).toBe(true);
    expect(input.disabled).toBe(true);
    expect(input.value).toBe('1');
    expect(input.nextElementSibling).toBe(input.labels[0]);
    expect(input.hasAttribute('switch')).toBe(type === 'switch');
    expect(input.getAttribute('role')).toBe(
      type === 'switch' ? 'switch' : null,
    );
  }
});

test('keeps select placeholder values and preserves optgroups, selection, and disabled options', () => {
  const field = render({
    form_input__type: 'select',
    form_input__multiple: true,
    form_input__value: 'snow',
    form_input__options: [
      { value: '', label: 'Choose a topic', disabled: true },
      { value: 'tide', label: 'Tides', group: 'Water', selected: true },
      { value: 'wind', label: 'Wind', group: 'Air' },
      { value: 'snow', label: 'Snow', group: 'Water', disabled: true },
    ],
  });
  const select = field.querySelector('select');
  expect(select.multiple).toBe(true);
  expect([...select.options].map((option) => option.value)).toEqual([
    '',
    'tide',
    'snow',
    'wind',
  ]);
  expect(
    [...select.querySelectorAll('optgroup')].map((group) => group.label),
  ).toEqual(['Water', 'Air']);
  expect([...select.selectedOptions].map((option) => option.value)).toEqual([
    'tide',
    'snow',
  ]);
  expect(select.options[0].disabled).toBe(true);
  expect(select.options[2].disabled).toBe(true);
});

test('uses accessible legends and connects descriptions for radio tiles', () => {
  const group = render({
    form_input__type: 'radios',
    form_input__name: 'session',
    form_input__id: 'session-picker',
    form_input__style: 'tiles',
    form_input__show_label: false,
    form_input__required: true,
    form_input__help: 'Choose one time.',
    form_input__error: 'Reselect an available time.',
    form_input__options: [
      {
        value: 'morning',
        label: 'Morning',
        description: 'Begins at 9 am.',
        checked: true,
      },
      { value: 'evening', label: 'Evening', disabled: true },
    ],
  }).querySelector('fieldset');
  const [first, last] = group.querySelectorAll('input');
  expect(group.tagName).toBe('FIELDSET');
  expect(group.className).toContain('form-item--tiles');
  expect(group.querySelector('legend.visually-hidden').textContent).toBe(
    'Field label (required)',
  );
  expect(first.id).toBe('session-picker-1');
  expect(first.name).toBe('session');
  expect(first.type).toBe('radio');
  expect(first.required).toBe(true);
  expect(first.checked).toBe(true);
  expect(first.labels[0].textContent).toBe('Morning');
  expect(last.disabled).toBe(true);
  expect(first.getAttribute('aria-invalid')).toBe('true');
  expect(descriptionText(group, first)).toEqual([
    'Choose one time.',
    'Reselect an available time.',
    'Begins at 9 am.',
  ]);
});

test('uses a required legend for checkbox groups and leaves each choice optional', () => {
  const group = render({
    form_input__type: 'checkboxes',
    form_input__required: true,
    form_input__options: [
      { value: 'morning', label: 'Morning', description: 'Only in tiles.' },
      { value: 'evening', label: 'Evening', checked: true },
    ],
  }).querySelector('fieldset');
  const [first, last] = group.querySelectorAll('input[type=checkbox]');
  expect(group.querySelector('legend').textContent).toContain('(required)');
  expect(first.required).toBe(false);
  expect(last.checked).toBe(true);
  expect(group.textContent).not.toContain('Only in tiles.');
});

test('sets native constraints on the controls that support them', () => {
  const range = render({
    form_input__type: 'range',
    form_input__value: 0,
    form_input__min: 0,
    form_input__max: 4,
    form_input__step: 0.5,
    form_input__multiple: true,
    form_input__placeholder: 'Not a range attribute',
  }).querySelector('input');
  expect(range.getAttribute('value')).toBe('0');
  expect(range.min).toBe('0');
  expect(range.max).toBe('4');
  expect(range.step).toBe('0.5');
  expect(range.hasAttribute('multiple')).toBe(false);
  expect(range.hasAttribute('placeholder')).toBe(false);

  const file = render({
    form_input__type: 'file',
    form_input__accept: 'image/*',
    form_input__multiple: true,
    form_input__value: 'picture.jpg',
  }).querySelector('input');
  expect(file.accept).toBe('image/*');
  expect(file.multiple).toBe(true);
  expect(file.hasAttribute('value')).toBe(false);

  const textarea = render({
    form_input__type: 'textarea',
    form_input__rows: 4,
    form_input__value: 'First line\nSecond line',
    form_input__readonly: true,
  }).querySelector('textarea');
  expect(textarea.value).toBe('First line\nSecond line');
  expect(textarea.rows).toBe(4);
  expect(textarea.readOnly).toBe(true);
});
