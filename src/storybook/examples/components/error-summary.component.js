/**
 * @file Pairs Error Summary with the kit’s registration fields.
 */

import ctaTwig from '../../../components/cta/cta.twig';
import inputTwig from '../../../components/forms/form-input/form-input.twig';
import formTwig from '../../../components/forms/forms.twig';
import '../../../components/forms/form-input/form-input.js';

const fields = [
  {
    form_input__type: 'email',
    form_input__label: 'Email address',
    form_input__value: 'reader@example',
    form_input__autocomplete: 'email',
  },
  {
    form_input__type: 'radios',
    form_input__label: 'Workshop session',
    form_input__options: [
      { value: 'morning', label: 'Morning' },
      { value: 'afternoon', label: 'Afternoon' },
    ],
  },
  {
    form_input__type: 'tags',
    form_input__label: 'Topics',
    form_input__help: 'Add a topic or choose a suggestion.',
    form_input__options: [
      { value: 'bookbinding', label: 'Bookbinding' },
      { value: 'printmaking', label: 'Printmaking' },
    ],
  },
];

export function registrationForm(items) {
  const controls = items.map(({ message, target }, index) =>
    inputTwig({
      ...fields[index],
      form_input__id: target,
      form_input__name: target,
      form_input__error: message,
      form_input__required: true,
    }),
  );
  const submit = ctaTwig({
    cta__element: 'button',
    cta__button_type: 'submit',
    cta__modifiers: ['primary'],
    cta__text: 'Save registration',
  });

  return formTwig({
    forms__attributes: { 'aria-label': 'Workshop registration' },
    forms__fields_content: controls.join('') + submit,
  });
}
