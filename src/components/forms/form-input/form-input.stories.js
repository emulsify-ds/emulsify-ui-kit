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
import schema from './form-input.component.yml';
import docs from './form-input.docs.js';
import formInputTwig from './form-input.twig';

const componentName = 'Form Input';
const width = createContainerWidthControls({ componentName });
const theme = createContainerThemeControls({ componentName });
const fixture = argsFromSchema(schema.props);

const labels = {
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
  color: 'Color',
  range: 'Range',
  file: 'File',
  textarea: 'Textarea',
  select: 'Select',
  checkbox: 'Checkbox',
  switch: 'Switch',
  checkboxes: 'Checkboxes',
  radios: 'Radios',
  'checkbox-tiles': 'Checkbox Tiles',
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
const samples = {
  checkbox: { form_input__value: true },
  switch: { form_input__value: true },
  checkboxes: { form_input__options: choices },
  radios: { form_input__options: choices },
  select: { form_input__options: selectOptions },
  range: { form_input__min: 0, form_input__max: 100, form_input__value: 40 },
  color: { form_input__value: '#346780' },
  file: { form_input__accept: 'image/*' },
  textarea: { form_input__rows: 4 },
};
const appearance = { category: 'Appearance' };
const content = { category: 'Content' };
const behavior = { category: 'Behavior' };

export default {
  title: 'Components/Forms/Form Input',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        {
          name: 'Components/Forms/Form Input: Checkboxes',
          args: {
            inputType: 'checkboxes',
            form_input__label: 'Preferred times',
          },
        },
        {
          name: 'Components/Forms/Form Input: Radio Tiles',
          args: {
            inputType: 'radio-tiles',
            form_input__label: 'Preferred time',
          },
        },
        {
          name: 'Components/Forms/Form Input: Switch',
          args: { inputType: 'switch', form_input__label: 'Enable reminders' },
        },
        {
          name: 'Components/Forms/Form Input: Select',
          args: { inputType: 'select', form_input__label: 'Location' },
        },
        {
          name: 'Components/Forms/Form Input: Range',
          args: { inputType: 'range', form_input__label: 'Zoom level' },
        },
        {
          name: 'Components/Forms/Form Input: File',
          args: { inputType: 'file', form_input__label: 'Reference image' },
        },
        {
          name: 'Components/Forms/Form Input: Error',
          args: {
            inputType: 'email',
            form_input__label: 'Email address',
            form_input__error: 'Enter a complete email address.',
          },
        },
      ],
    },
  },
  args: {
    inputType: fixture.form_input__type,
    ...theme.args,
    ...width.args,
    form_input__label: fixture.form_input__label,
    form_input__show_label: fixture.form_input__show_label,
    form_input__help: fixture.form_input__help,
    form_input__placeholder: fixture.form_input__placeholder,
    form_input__error: fixture.form_input__error,
    form_input__required: fixture.form_input__required,
    form_input__disabled: fixture.form_input__disabled,
    form_input__readonly: fixture.form_input__readonly,
    form_input__multiple: fixture.form_input__multiple,
  },
  argTypes: {
    inputType: {
      name: 'Form Input Type',
      control: { type: 'select', labels },
      options: Object.keys(labels),
      table: appearance,
    },
    ...theme.argTypes,
    ...width.argTypes,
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
      description:
        'Used by text-like inputs, date and time inputs, and textareas.',
      control: 'boolean',
      table: behavior,
    },
    form_input__multiple: {
      name: 'Form Input Multiple',
      description: 'Used by select and file inputs.',
      control: 'boolean',
      table: behavior,
    },
  },
  render: renderTwig(
    withStorybookContainer(
      ({
        inputType,
        theme: _theme,
        themeVariation: _variation,
        width: _width,
        ...props
      }) => {
        const type =
          {
            'checkbox-tiles': 'checkboxes',
            'radio-tiles': 'radios',
          }[inputType] ?? inputType;

        return formInputTwig({
          ...fixture,
          ...samples[type],
          ...props,
          form_input__type: type,
          form_input__style: type === inputType ? 'default' : 'tiles',
          form_input__name: 'input-preview',
        });
      },
    ),
  ),
};

export const FormInput = {};
