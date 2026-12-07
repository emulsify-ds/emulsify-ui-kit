/**
 * @file Presents Error Summary examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';

import { argsFromSchema } from '../../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../../util/storybookContainer.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../../util/storybookContainerControls.js';
import { loadFormInputIcons } from '../../../util/storybookFormInputIcons.js';
import ctaTwig from '../../cta/cta.twig';
import inputTwig from '../form-input/form-input.twig';
import formTwig from '../forms.twig';
import schema from './error-summary.component.yml';
import docs from './error-summary.docs.js';
import template from './error-summary.twig';
import '../form-input/form-input.js';
import './error-summary.js';

const componentName = 'Error Summary';
const width = createContainerWidthControls({
  componentName,
  defaultWidth: 'narrow',
});
const theme = createContainerThemeControls({ componentName });
const fixture = argsFromSchema(schema.props);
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

function renderPreview({
  error_summary__heading,
  error_summary__text,
  error_summary__autofocus,
}) {
  const summary = template({
    ...fixture,
    error_summary__heading,
    error_summary__text,
    error_summary__autofocus,
    error_summary__id: 'error-summary-preview',
  });
  const controls = fixture.error_summary__items.map(
    ({ message, target }, index) =>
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

  return (
    summary +
    formTwig({
      forms__attributes: { 'aria-label': 'Workshop registration' },
      forms__fields_content: controls.join('') + submit,
    })
  );
}

export default {
  title: 'Components/Forms/Error Summary',
  tags: ['autodocs', 'experimental'],
  parameters: { docs },
  render: renderTwig(withStorybookContainer(renderPreview)),
  args: {
    ...width.args,
    ...theme.args,
    error_summary__heading: fixture.error_summary__heading,
    error_summary__text: 'Review these fields to complete your registration.',
    error_summary__autofocus: fixture.error_summary__autofocus,
  },
  argTypes: {
    ...width.argTypes,
    ...theme.argTypes,
    error_summary__heading: {
      name: 'Error Summary Heading',
      control: 'text',
      table: { category: 'Content' },
    },
    error_summary__text: {
      name: 'Error Summary Introduction',
      control: 'text',
      table: { category: 'Content' },
    },
    error_summary__autofocus: {
      name: 'Error Summary Autofocus',
      control: 'boolean',
      table: { category: 'Behavior' },
    },
  },
};

export const ErrorSummary = { loaders: [loadFormInputIcons] };
