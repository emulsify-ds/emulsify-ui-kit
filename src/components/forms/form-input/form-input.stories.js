/**
 * @file Previews one control or choice group and its field states.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../../util/storybookContainer.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../../util/storybookContainerControls.js';
import { loadFormInputIcons } from '../../../util/storybookFormInputIcons.js';
import schema from './form-input.component.yml';
import docs from './form-input.docs.js';
import examples from './form-input.examples.json' with { type: 'json' };
import formInputTwig from './form-input.twig';
import '../forms.js';
import './form-input.js';

const componentName = 'Form Inputs';
const width = createContainerWidthControls({ componentName });
const theme = createContainerThemeControls({ componentName });
const fixture = argsFromSchema(schema.props);

const textfieldTypes = {
  text: 'Text',
  email: 'Email',
  password: 'Password',
  tel: 'Telephone',
  url: 'URL',
  search: 'Search',
  number: 'Number',
  date: 'Date',
  time: 'Time',
  'datetime-local': 'Date and Time',
  month: 'Month',
  week: 'Week',
  tags: 'Tags',
};
const checkboxTypes = {
  checkbox: 'Checkbox',
  switch: 'Switch',
  checkboxes: 'Checkboxes',
  'checkbox-tiles': 'Checkbox Tiles',
};
const radioTypes = {
  radios: 'Radios',
  'radio-tiles': 'Radio Tiles',
};
const choices = [
  {
    value: 'morning',
    label: 'Morning',
    description: 'Start at 9 am.',
    checked: true,
  },
  { value: 'afternoon', label: 'Afternoon', description: 'Start at 1 pm.' },
  {
    value: 'evening',
    label: 'Evening',
    description: 'Start at 5 pm.',
    disabled: true,
  },
];
const selectOptions = [
  { value: '', label: 'Choose a location', selected: true },
  { value: 'library', label: 'Library', group: 'Public buildings' },
  {
    value: 'community-center',
    label: 'Community center',
    group: 'Public buildings',
  },
  { value: 'park', label: 'Park', group: 'Outdoor spaces' },
];
const multipleOptions = [
  { value: 'paper', label: 'Paper', selected: true },
  { value: 'thread', label: 'Linen thread', selected: true },
  { value: 'ink', label: 'Ink' },
  { value: 'brush', label: 'Brush' },
];
const samples = {
  checkbox: { form_input__checked: true },
  switch: { form_input__checked: true },
  checkboxes: { form_input__options: choices },
  radios: { form_input__options: choices },
  select: { form_input__options: selectOptions },
  tags: {
    form_input__options: examples.tags,
    form_input__value: 'Printmaking,Bookbinding,Typography',
  },
  range: { form_input__min: 0, form_input__max: 100, form_input__value: 40 },
  color: { form_input__value: '#346780' },
  file: { form_input__accept: 'image/*' },
  textarea: { form_input__rows: 4 },
};
const appearance = { category: 'Appearance' };
const content = { category: 'Content' };
const behavior = { category: 'Behavior' };

const fieldControls = {
  form_input__label_style: {
    name: 'Label Style',
    description:
      'Floating applies to text-like fields and textareas. Date and time fields use Above in its place.',
    control: {
      type: 'select',
      labels: { above: 'Above', floating: 'Floating', contained: 'Contained' },
    },
    options: ['above', 'floating', 'contained'],
    table: appearance,
    if: { arg: 'form_input__show_label', truthy: true },
  },
  form_input__label: {
    name: 'Form Input Label',
    control: 'text',
    table: content,
  },
  form_input__show_label: {
    name: 'Form Input Show Label',
    control: 'boolean',
    table: content,
  },
  form_input__help: {
    name: 'Form Input Help',
    control: 'text',
    table: content,
  },
  form_input__placeholder: {
    name: 'Form Input Placeholder',
    description: 'Used by text-like inputs and textareas.',
    control: 'text',
    table: content,
  },
  form_input__error: {
    name: 'Form Input Error',
    control: 'text',
    table: content,
  },
  contactOptions: {
    name: 'Contact Options',
    description: 'Show choices with a portrait, name, and role.',
    control: 'boolean',
    table: content,
    if: { arg: 'form_input__searchable', truthy: true },
  },
  form_input__required: {
    name: 'Form Input Required',
    control: 'boolean',
    table: behavior,
  },
  form_input__disabled: {
    name: 'Form Input Disabled',
    control: 'boolean',
    table: behavior,
  },
  form_input__readonly: {
    name: 'Form Input Read Only',
    control: 'boolean',
    table: behavior,
  },
  form_input__multiple: {
    name: 'Form Input Multiple',
    control: 'boolean',
    table: behavior,
  },
  form_input__searchable: {
    name: 'Form Input Searchable',
    control: 'boolean',
    table: behavior,
  },
  form_input__show_password_toggle: {
    name: 'Password Reveal',
    control: 'boolean',
    table: behavior,
    if: { arg: 'inputType', eq: 'password' },
  },
};
const optionalControls = [
  'form_input__label_style',
  'form_input__placeholder',
  'form_input__required',
  'form_input__readonly',
  'form_input__multiple',
  'form_input__searchable',
  'form_input__show_password_toggle',
  'contactOptions',
];
const textfieldControls = [
  'form_input__label_style',
  'form_input__placeholder',
  'form_input__required',
  'form_input__readonly',
];
const multipleControls = ['form_input__required', 'form_input__multiple'];
const baseline = 'Components/Forms/Form Input';

export default {
  title: 'Components/Forms/Form Inputs',
  tags: ['autodocs', 'experimental'],
  parameters: { docs },
};

function preview(
  defaultType,
  {
    labels,
    label = fixture.form_input__label,
    controls = ['form_input__required'],
    loaders,
    percy,
  } = {},
) {
  const argTypes = Object.fromEntries(
    Object.entries(fieldControls).filter(
      ([prop]) => !optionalControls.includes(prop) || controls.includes(prop),
    ),
  );
  if (defaultType === 'select') {
    argTypes.form_input__label_style = {
      ...fieldControls.form_input__label_style,
      options: ['above', 'contained'],
      description: 'Choose a label above the field or within its frame.',
    };
  }

  return {
    loaders,
    parameters: percy ? { percy } : {},
    args: {
      ...(labels && { inputType: defaultType }),
      ...theme.args,
      ...width.args,
      ...Object.fromEntries(
        Object.keys(argTypes).map((prop) => [
          prop,
          prop === 'contactOptions' ? false : fixture[prop],
        ]),
      ),
      form_input__label: label,
    },
    argTypes: {
      ...(labels && {
        inputType: {
          name: 'Input Type',
          control: { type: 'select', labels },
          options: Object.keys(labels),
          table: appearance,
        },
      }),
      ...theme.argTypes,
      ...width.argTypes,
      ...argTypes,
    },
    render: renderTwig(
      withStorybookContainer(({ inputType, contactOptions, ...args }) => {
        const variant =
          labels && Object.hasOwn(labels, inputType) ? inputType : defaultType;
        const type =
          {
            'checkbox-tiles': 'checkboxes',
            'radio-tiles': 'radios',
          }[variant] ?? variant;
        const props = Object.fromEntries(
          Object.entries(args).filter(([prop]) =>
            Object.hasOwn(argTypes, prop),
          ),
        );
        const showContacts =
          type === 'select' && props.form_input__searchable && contactOptions;

        return formInputTwig({
          ...fixture,
          ...samples[type],
          ...props,
          ...(type === 'select' &&
            props.form_input__multiple && {
              form_input__options: multipleOptions,
            }),
          ...(showContacts && { form_input__options: examples.contacts }),
          form_input__label:
            showContacts && props.form_input__label === label
              ? 'Contact'
              : props.form_input__label ||
                (type === 'text'
                  ? fixture.form_input__label
                  : labels?.[variant]) ||
                label,
          form_input__type: type,
          form_input__style: type === variant ? 'default' : 'tiles',
          form_input__name: 'input-preview',
        });
      }),
    ),
  };
}

export const Textfield = preview(fixture.form_input__type, {
  labels: textfieldTypes,
  label: null,
  controls: [...textfieldControls, 'form_input__show_password_toggle'],
  loaders: [loadFormInputIcons],
  percy: {
    name: `${baseline}: Form Input`,
    additionalSnapshots: [
      {
        name: `${baseline}: Tags`,
        args: { inputType: 'tags' },
        waitForSelector: '.js-form-input__editor',
      },
      {
        name: `${baseline}: Error`,
        args: {
          inputType: 'email',
          form_input__label: 'Email address',
          form_input__error: 'Enter a complete email address.',
        },
      },
    ],
  },
});

export const Checkbox = preview('checkbox', {
  labels: checkboxTypes,
  label: 'Enable reminders',
  percy: {
    additionalSnapshots: [
      {
        name: `${baseline}: Checkboxes`,
        args: { inputType: 'checkboxes', form_input__label: 'Preferred times' },
      },
      {
        name: `${baseline}: Switch`,
        args: { inputType: 'switch' },
      },
    ],
  },
});

export const Radio = preview('radios', {
  labels: radioTypes,
  label: 'Preferred time',
  percy: {
    additionalSnapshots: [
      {
        name: `${baseline}: Radio Tiles`,
        args: { inputType: 'radio-tiles' },
      },
    ],
  },
});

export const Textarea = preview('textarea', {
  label: 'Project notes',
  controls: textfieldControls,
});

export const Select = preview('select', {
  label: 'Location',
  controls: [
    ...multipleControls,
    'form_input__label_style',
    'form_input__searchable',
    'contactOptions',
  ],
  percy: {
    name: `${baseline}: Select`,
    additionalSnapshots: [
      {
        name: `${baseline}: Searchable Select`,
        args: { form_input__searchable: true },
        waitForSelector: '.js-form-input__editor',
      },
      {
        name: `${baseline}: Searchable Multiple Select`,
        args: { form_input__searchable: true, form_input__multiple: true },
        waitForSelector: '.js-form-input__editor',
      },
      {
        name: `${baseline}: Contact Options`,
        args: { form_input__searchable: true, contactOptions: true },
        waitForSelector: '.js-form-input__editor',
      },
    ],
  },
});

export const Range = preview('range', {
  label: 'Zoom level',
  controls: [],
  percy: { name: `${baseline}: Range` },
});

export const Color = preview('color', { label: 'Accent color', controls: [] });

export const File = preview('file', {
  label: 'Reference image',
  controls: multipleControls,
  percy: { name: `${baseline}: File` },
});
