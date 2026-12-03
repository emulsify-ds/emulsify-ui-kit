/**
 * @file Presents Components/Forms examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';

import docs from './forms.docs.js';
import component from './forms.component.yml';
import formsTwig from './forms.twig';
import checkboxTwig from './checkbox/checkbox.twig';
import radioTwig from './radio/radio.twig';
import selectTwig from './select/select.twig';
import fieldsetTwig from './_fieldset.twig';
import formElementTwig from './_form-element.twig';
import formLabelTwig from './_form-label.twig';
import inputTwig from './_input.twig';
import textareaTwig from './_textarea.twig';
import ctaTwig from '../cta/cta.twig';

const componentName = 'Forms';
const width = createContainerWidthControls({ componentName });
const theme = createContainerThemeControls({ componentName });
const fixture = argsFromSchema(component.props);

const checkboxes = [
  { title: 'Book repair', checked: 'checked' },
  { title: 'Printmaking' },
  { title: 'Community archives', disabled: 'disabled' },
];
const radios = [
  { title: 'Morning', checked: 'checked' },
  { title: 'Afternoon' },
  { title: 'Evening', disabled: 'disabled' },
];
const select = [
  { value: '', title: 'Choose a location' },
  { value: 'library', title: 'Library' },
  { value: 'community-center', title: 'Community center' },
];

const textFields = [
  {
    id: 'forms-name',
    name: 'name',
    type: 'text',
    title: 'Name',
    required: true,
    autocomplete: 'name',
  },
  {
    id: 'forms-email',
    name: 'email',
    type: 'email',
    title: 'Email address',
    autocomplete: 'email',
    required: true,
    value: 'reader@',
    help: 'We will send a confirmation to this address.',
    error: 'Enter a complete email address, such as reader@example.com.',
  },
  {
    id: 'forms-website',
    name: 'website',
    type: 'url',
    title: 'Website',
    autocomplete: 'url',
  },
  {
    id: 'forms-places',
    name: 'places',
    type: 'number',
    title: 'Places needed',
  },
  {
    id: 'forms-notes',
    name: 'notes',
    rows: 3,
    title: 'Access needs',
    multiline: true,
  },
];

function renderTextfield(
  { title, help, error, multiline, ...field },
  requiredLabel,
) {
  const helpId = help ? `${field.id}--description` : null;
  const errorId = error ? `${field.id}--error` : null;
  const fieldAttributes = {
    ...field,
    'aria-describedby': [helpId, errorId].filter(Boolean).join(' ') || null,
    'aria-invalid': error ? 'true' : null,
  };
  const label = formLabelTwig({
    form_label__attributes: { for: field.id },
    title,
    required: field.required,
    forms__required_label: requiredLabel,
  });
  const children = multiline
    ? textareaTwig({ textarea__attributes: fieldAttributes })
    : inputTwig({ input__attributes: fieldAttributes });

  return formElementTwig({
    label,
    label_display: 'before',
    description: { content: help, attributes: { id: helpId } },
    description_display: 'after',
    errors: error,
    error_attributes: { id: errorId },
    children,
  });
}

function renderTextFields() {
  const requiredLabel = fixture.forms__required_label;
  const group = fieldsetTwig({
    legend: { title: 'Workshop registration' },
    forms__required_label: requiredLabel,
    children: textFields
      .map((field) => renderTextfield(field, requiredLabel))
      .join(''),
  });
  const submit = ctaTwig({
    cta__element: 'button',
    cta__button_type: 'submit',
    cta__text: 'Register',
    cta__modifiers: ['primary'],
  });
  return group + submit;
}

const fieldRenderers = {
  'text-fields': renderTextFields,
  checkboxes: () => checkboxTwig({ checkboxes }),
  'radio-buttons': () => radioTwig({ radios }),
  select: () => selectTwig({ select }),
};

export default {
  title: 'Components/Forms',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      name: 'Components/Forms: Textfields Examples',
      additionalSnapshots: [
        {
          name: 'Components/Forms: Checkboxes',
          args: { fieldType: 'checkboxes' },
        },
        {
          name: 'Components/Forms: Radio Buttons',
          args: { fieldType: 'radio-buttons' },
        },
        {
          name: 'Components/Forms: Select Dropdowns',
          args: { fieldType: 'select' },
        },
      ],
    },
  },
  args: {
    ...width.args,
    ...theme.args,
    fieldType: 'text-fields',
  },
  argTypes: {
    ...width.argTypes,
    ...theme.argTypes,
    fieldType: {
      name: 'Field Type',
      control: {
        type: 'select',
        labels: {
          'text-fields': 'Text Fields',
          checkboxes: 'Checkboxes',
          'radio-buttons': 'Radio Buttons',
          select: 'Select',
        },
      },
      options: Object.keys(fieldRenderers),
      table: { category: 'Content' },
    },
  },
  render: renderTwig(
    withStorybookContainer(({ fieldType }) =>
      formsTwig({
        ...fixture,
        forms__attributes: { method: 'post' },
        forms__fields_content: fieldRenderers[fieldType](),
      }),
    ),
  ),
};

export const Forms = {};
