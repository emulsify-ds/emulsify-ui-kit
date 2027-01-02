/**
 * @file Tests the native markup and accessibility of Form Input.
 */

import {
  createTwigTestRenderer,
  readTwigAsset,
} from '../../../helpers/twig.js';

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

test.each([
  ['text', 'text'],
  ['color', 'color'],
  ['file', 'file'],
  ['checkbox', 'checkbox'],
  ['textarea', null],
  ['select', null],
])(
  'passes extra native attributes to %s and protects its identity',
  (type, nativeType) => {
    const field = render({
      form_input__type: type,
      form_input__id: 'brand-color',
      form_input__name: 'brand',
      form_input__help: 'Choose a color.',
      form_input__error: 'A color is required.',
      form_input__attributes: { id: 'wrapper' },
      form_input__control_attributes: {
        id: 'wrong',
        name: 'wrong',
        type: 'hidden',
        'data-token': 'brand "&" accent',
        'aria-describedby': 'hint result',
        class: 'js-brand',
      },
    });
    const control = field.querySelector('input, select, textarea');
    expect(field.id).toBe('wrapper');
    expect(field.hasAttribute('data-token')).toBe(false);
    expect(control.id).toBe('brand-color');
    expect(control.labels[0].htmlFor).toBe(control.id);
    expect(control.name).toBe('brand');
    expect(control.getAttribute('type')).toBe(nativeType);
    expect(control.dataset.token).toBe('brand "&" accent');
    expect(control.classList.contains('js-brand')).toBe(true);
    expect(control.getAttribute('aria-describedby')).toBe(
      'brand-color--description brand-color--error hint result',
    );
  },
);

test('protects field identity and help from mixed-case HTML attributes', () => {
  const field = render({
    form_input__id: 'user-email',
    form_input__name: 'address',
    form_input__type: 'email',
    form_input__help: 'Enter your email address.',
    form_input__control_attributes: {
      ID: 'wrong',
      Name: 'wrong',
      TYPE: 'hidden',
      'ARIA-DESCRIBEDBY': 'more',
    },
  });
  const input = field.querySelector('input');
  expect([input.id, input.name, input.type]).toEqual([
    'user-email',
    'address',
    'email',
  ]);
  expect(input.getAttribute('aria-describedby')).toBe(
    'user-email--description more',
  );
});

test.each([
  ['date', 'js-form-input__picker-source'],
  ['tags', 'js-form-input__combobox'],
  ['password', 'js-form-input__password-source'],
])(
  'keeps the native %s behavior hook alongside caller classes',
  (type, hook) => {
    const field = render({
      form_input__type: type,
      form_input__show_password_toggle: true,
      form_input__control_attributes: { class: ['custom'] },
    });
    expect(field.querySelector(`input.custom.${hook}`)).not.toBeNull();
  },
);

test.each(['checkboxes', 'radios'])(
  'applies extra attributes to the %s after their own descriptions',
  (type) => {
    const field = render({
      form_input__type: type,
      form_input__name: 'plan',
      form_input__style: 'tiles',
      form_input__help: 'Choose a plan.',
      form_input__options: [
        { label: 'Basic', value: 'basic', description: 'For one person.' },
        { label: 'Team', value: 'team' },
      ],
      form_input__control_attributes: {
        id: 'wrong',
        'data-plan': 'pricing',
        'aria-describedby': ['terms', 'notice'],
      },
    });
    const choices = field.querySelectorAll('input[data-plan="pricing"]');
    expect([...choices].map((choice) => choice.id)).toEqual([
      'plan-1',
      'plan-2',
    ]);
    expect(choices[0].getAttribute('aria-describedby')).toBe(
      'plan--description plan-1--description terms notice',
    );
    expect(choices[1].getAttribute('aria-describedby')).toBe(
      'plan--description terms notice',
    );
  },
);

test.each(['text', 'radios'])(
  'renders the shared, decorative error symbol for a %s field',
  (type) => {
    const field = render({
      form_input__type: type,
      form_input__error: 'Choose an available option.',
      form_input__options: [{ label: 'First', value: 'first' }],
    });
    const error = field.querySelector('.form-item--error-message');
    const icon = error.querySelector('svg');
    const path = readTwigAsset('@assets/icons/circle-exclamation.svg').match(
      /<path d="([^"]+)"/u,
    )[1];

    expect(error.textContent.trim()).toBe('Choose an available option.');
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(icon.querySelector('path').getAttribute('d')).toBe(path);
  },
);

test('adds decorative icons to semantic text, date, and time fields', () => {
  for (const type of [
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
  ]) {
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
  for (const type of ['text', 'textarea']) {
    expect(
      render({ form_input__type: type }).querySelector('.form-input__control'),
    ).toBeNull();
  }
});

test('offers a labelled password button only when the password field opts in', () => {
  const props = {
    form_input__type: 'password',
    form_input__name: 'new-password',
    form_input__show_password_label: 'Show the new password',
    form_input__hide_password_label: 'Hide the new password',
  };
  const field = render({ ...props, form_input__show_password_toggle: true });
  const button = field.querySelector('button');
  expect(button.type).toBe('button');
  expect(button.hidden).toBe(true);
  expect(button.getAttribute('aria-controls')).toBe('new-password');
  expect(button.getAttribute('aria-label')).toBe('Show the new password');
  expect(button.dataset.formInputHidePasswordLabel).toBe(
    'Hide the new password',
  );
  const icons = button.querySelectorAll(
    'svg.icon[aria-hidden="true"][focusable="false"] > path',
  );
  expect(icons).toHaveLength(2);
  expect(icons[0].getAttribute('d')).not.toBe(icons[1].getAttribute('d'));
  expect(field.querySelector('input').type).toBe('password');
  expect(render(props).querySelector('button')).toBeNull();
  expect(
    render({
      ...props,
      form_input__type: 'text',
      form_input__show_password_toggle: true,
    }).querySelector('button'),
  ).toBeNull();
});

test('places a floating label before its input and keeps the placeholder, icon, and error association', () => {
  const field = render({
    form_input__type: 'tel',
    form_input__label_style: 'floating',
    form_input__id: 'phone',
    form_input__placeholder: '+1 555 0123',
    form_input__required: true,
    form_input__help: 'Include the country code.',
    form_input__error: 'Enter a phone number.',
  });
  const frame = field.querySelector('.form-input__control--floating');
  const [label, input, icon] = frame.children;

  expect(field.querySelectorAll('label')).toHaveLength(1);
  expect(input.id).toBe('phone');
  expect(input.labels[0]).toBe(label);
  expect(input.placeholder).toBe('+1 555 0123');
  expect(label.textContent).toBe('Field label (required)');
  expect(label.getAttribute('dir')).toBe('auto');
  expect(icon.getAttribute('aria-hidden')).toBe('true');
  expect(descriptionText(field, input)).toEqual([
    'Include the country code.',
    'Enter a phone number.',
  ]);
});

test.each(['text', 'textarea'])(
  'uses a blank placeholder marker for a floating %s label without example text',
  (type) => {
    const field = render({
      form_input__type: type,
      form_input__label_style: 'floating',
    });
    const control = field.querySelector('input, textarea');
    const frame = field.querySelector('.form-input__control--floating');

    expect(frame.firstElementChild).toBe(control.labels[0]);
    expect(control.placeholder).toBe(' ');
  },
);

test.each(['textarea', 'text', 'date', 'select'])(
  'contains the %s label and leaves native placeholders unchanged',
  (type) => {
    const field = render({
      form_input__type: type,
      form_input__label_style: 'contained',
    });
    const frame = field.querySelector('.form-input__control--contained');
    const control = frame.querySelector('input, textarea, select');

    expect(frame.firstElementChild).toBe(control.labels[0]);
    expect(control.hasAttribute('placeholder')).toBe(false);
  },
);

test.each([
  ['email', 'floating', false],
  ['text', 'unknown', true],
  ['date', 'floating', true],
  ['select', 'floating', true],
  ['range', 'contained', true],
  ['checkbox', 'contained', true],
])(
  'uses the normal label placement for %s, %s, visible=%s',
  (type, style, visible) => {
    const field = render({
      form_input__type: type,
      form_input__label_style: style,
      form_input__show_label: visible,
    });
    const control = field.querySelector('input, select');
    const [label] = control.labels;

    expect(
      field.querySelector(
        '.form-input__control--floating, .form-input__control--contained',
      ),
    ).toBeNull();
    expect(label.parentElement.classList.contains('form-item')).toBe(true);
    expect(label.classList.contains('visually-hidden')).toBe(!visible);
    expect(control.hasAttribute('placeholder')).toBe(false);
  },
);

test('renders a checkbox and switch with native state and the label after the control', () => {
  for (const type of ['checkbox', 'switch']) {
    const field = render({
      form_input__type: type,
      form_input__checked: true,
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

test.each([
  ['checkbox', true, 'workshop'],
  ['checkbox', false, 'workshop'],
  ['switch', true, 0],
  ['switch', null, 0],
])(
  'renders %s checked=%s with the supplied value %s',
  (type, checked, value) => {
    const input = render({
      form_input__type: type,
      form_input__checked: checked,
      form_input__value: value,
    }).querySelector('input');

    expect(input.checked).toBe(checked === true);
    expect(input.value).toBe(String(value));
  },
);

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

test('renders tags as a labeled native text field with a datalist of suggestions', () => {
  const field = render({
    form_input__type: 'tags',
    form_input__id: 'topics',
    form_input__name: 'topics[]',
    form_input__value: 'Science,History',
    form_input__readonly: true,
    form_input__help: 'Add a topic.',
    form_input__remove_label: 'Delete @value',
    form_input__options: [
      { value: 'Science', label: 'Science & technology' },
      { value: 'History', label: 'History', disabled: true },
    ],
  });
  const input = field.querySelector('input.js-form-input__combobox');

  expect(input.type).toBe('text');
  expect(input.name).toBe('topics[]');
  expect(input.value).toBe('Science,History');
  expect(input.readOnly).toBe(true);
  expect(input.labels[0].id).toBe('topics--label');
  expect(input.list.id).toBe('topics--datalist');
  expect(
    [...input.list.options].map(({ value, label, disabled }) => [
      value,
      label,
      disabled,
    ]),
  ).toEqual([
    ['Science', 'Science & technology', false],
    ['History', 'History', true],
  ]);
  expect(input.dataset.formInputRemoveLabel).toBe('Delete @value');
  expect(input.dataset.formInputMoveLaterLabel).toBe('Move later');
  expect(descriptionText(field, input)).toEqual(['Add a topic.']);
});

test('supports free-entry tags without a datalist when there are no suggestions', () => {
  const field = render({ form_input__type: 'tags' });

  expect(field.querySelector('input.js-form-input__combobox').list).toBeNull();
  expect(field.querySelector('datalist')).toBeNull();
});

test('adds opt-in searchable select metadata and keeps native option text and values usable', () => {
  const props = {
    form_input__type: 'select',
    form_input__name: 'contact',
    form_input__required: true,
    form_input__options: [
      {
        value: 'avery',
        label: 'Avery & Morgan',
        description: 'Collections archivist',
        image_src: '/images/avery.webp',
        group: 'Special collections',
        selected: true,
      },
      {
        value: 'jordan',
        label: 'Jordan Lee',
        description: '<b>Library assistant</b>',
        image_src: 'javascript:alert(1)',
        disabled: true,
      },
    ],
  };
  const field = render({ ...props, form_input__searchable: true });
  const select = field.querySelector('select.js-form-input__combobox');
  const [avery, jordan] = select.options;

  expect(select.labels[0].id).toBe('contact--label');
  expect(select.required).toBe(true);
  expect(select.value).toBe('avery');
  expect(avery.parentElement.label).toBe('Special collections');
  expect(avery.textContent).toBe('Avery & Morgan — Collections archivist');
  expect({ ...avery.dataset }).toEqual({
    optionLabel: 'Avery & Morgan',
    optionDescription: 'Collections archivist',
    optionImage: '/images/avery.webp',
  });
  expect(jordan.disabled).toBe(true);
  expect(jordan.textContent).toBe('Jordan Lee — <b>Library assistant</b>');
  expect(jordan.children).toHaveLength(0);
  expect(jordan.hasAttribute('data-option-image')).toBe(false);

  const native = render(props).querySelector('select');
  expect(native.classList.contains('js-form-input__combobox')).toBe(false);
  expect(native.options[0].textContent).toBe('Avery & Morgan');
  expect(native.options[0].hasAttribute('data-option-label')).toBe(false);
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

const stars = {
  form_input__type: 'radios',
  form_input__style: 'stars',
  form_input__name: 'score',
  form_input__label: 'Your rating',
  form_input__options: [
    { value: 1, label: '1 star' },
    { value: 2, label: '2 stars' },
    { value: 3, label: '3 stars' },
  ],
};

test('keeps a required rating as named radio buttons with a legend', () => {
  const field = render({ ...stars, form_input__required: true });
  const group = field.querySelector('fieldset[data-form-input-style="stars"]');
  expect(group.querySelector('legend').textContent).toBe(
    'Your rating (required)',
  );
  const radios = [...group.querySelectorAll('input[type=radio]')];
  expect(radios.map((radio) => radio.labels[0].textContent)).toEqual([
    '1 star',
    '2 stars',
    '3 stars',
  ]);
  expect(
    radios.every((radio) => radio.required && radio.name === 'score'),
  ).toBe(true);
  expect(radios[0].validity.valueMissing).toBe(true);
  radios[1].click();
  expect(radios[0].validity.valueMissing).toBe(false);
  expect(group.querySelector(':checked').value).toBe('2');
});

test('associates rating instructions and errors with every star', () => {
  const field = render({
    ...stars,
    form_input__help: 'Choose one to three stars.',
    form_input__error: 'Select a rating.',
  });
  for (const radio of field.querySelectorAll('input')) {
    expect(radio.getAttribute('aria-invalid')).toBe('true');
    expect(descriptionText(field, radio)).toEqual([
      'Choose one to three stars.',
      'Select a rating.',
    ]);
  }
});

test('disables the entire rating without dropping the selected value', () => {
  const field = render({
    ...stars,
    form_input__disabled: true,
    form_input__options: [
      { value: 1, label: '1 star', checked: true },
      { value: 2, label: '2 stars' },
    ],
  });
  expect(field.querySelector('fieldset').disabled).toBe(true);
  expect(field.querySelectorAll('input:disabled')).toHaveLength(2);
  field.querySelector('input[value="2"]').click();
  expect(field.querySelector(':checked').value).toBe('1');
});

test('ignores the stars style for independent checkboxes', () => {
  const field = render({ ...stars, form_input__type: 'checkboxes' });
  expect(field.querySelector('[data-form-input-style]')).toBeNull();
  expect(field.querySelectorAll('input[type=checkbox]')).toHaveLength(3);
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
