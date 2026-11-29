/**
 * @file Presents Components/Forms examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import { createContainerThemeControls } from '../../util/storybookContainerControls.js';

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

const themeControls = createContainerThemeControls();

const renderForm =
  (fields) =>
  (args, { viewMode } = {}) =>
    renderTwig(
      withStorybookContainer((formArgs) =>
        formsTwig({
          ...formArgs,
          forms__attributes: { method: 'post' },
          forms__fields_content: fields(formArgs),
        }),
      ),
      { wrapper: viewMode === 'docs' ? 'div' : 'main' },
    )(args);

export default {
  title: 'Components/Forms',
  tags: ['autodocs'],
  parameters: { docs },
  args: { ...argsFromSchema(component.props), ...themeControls.args },
  argTypes: themeControls.argTypes,
};

export const Checkboxes = {
  render: renderForm(checkboxTwig),
  args: {
    checkboxes: [
      { title: 'Book repair', checked: 'checked' },
      { title: 'Printmaking' },
      { title: 'Community archives', disabled: 'disabled' },
    ],
  },
};

export const RadioButtons = {
  render: renderForm(radioTwig),
  args: {
    radios: [
      { title: 'Morning', checked: 'checked' },
      { title: 'Afternoon' },
      { title: 'Evening', disabled: 'disabled' },
    ],
  },
};

export const SelectDropdowns = {
  render: renderForm(selectTwig),
  args: {
    select: [
      { value: '', title: 'Choose a location' },
      { value: 'library', title: 'Library' },
      { value: 'community-center', title: 'Community center' },
    ],
  },
};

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

export const TextfieldsExamples = {
  render: renderForm(({ fields, forms__required_label: requiredLabel }) => {
    const group = fieldsetTwig({
      legend: { title: 'Workshop registration' },
      forms__required_label: requiredLabel,
      children: fields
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
  }),
  args: {
    fields: [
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
    ],
  },
};
