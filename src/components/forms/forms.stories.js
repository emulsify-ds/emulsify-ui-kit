/**
 * @file Presents the full Forms fixture in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import containerTwig from '../../layout/container/container.twig';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import { loadFormInputIcons } from '../../util/storybookFormInputIcons.js';
import ctaTwig from '../cta/cta.twig';
import errorSummaryTwig from './error-summary/error-summary.twig';
import fieldsetTwig from './_fieldset.twig';
import formElementTwig from './_form-element.twig';
import formLabelTwig from './_form-label.twig';
import inputTwig from './_input.twig';
import inputExamples from './form-input/form-input.examples.json' with { type: 'json' };
import formInputTwig from './form-input/form-input.twig';
import schema from './forms.component.yml';
import docs from './forms.docs.js';
import formsTwig from './forms.twig';
import searchTwig from './search/search.twig';
import './forms.js';
import './error-summary/error-summary.js';
import './form-input/form-input.js';

const componentName = 'Kitchen Sink Form';
const width = createContainerWidthControls({ componentName });
const theme = createContainerThemeControls({ componentName });
const fixture = argsFromSchema(schema.props);
const headingId = 'kitchen-sink-form-heading';

const locationOptions = [
  { value: '', label: 'Choose a location', selected: true },
  { value: 'library', label: 'Library' },
  { value: 'community-center', label: 'Community center' },
];

const fieldsets = [
  {
    legend: 'Text inputs',
    fields: [
      { type: 'text', name: 'name', label: 'Full name', autocomplete: 'name' },
      {
        type: 'email',
        name: 'email',
        label: 'Email address',
        autocomplete: 'email',
        help: 'We will send your confirmation to this address.',
      },
      {
        type: 'password',
        name: 'password',
        label: 'New password',
        autocomplete: 'new-password',
        help: 'Use a passphrase you can remember.',
      },
      {
        type: 'tel',
        name: 'phone',
        label: 'Phone number',
        autocomplete: 'tel',
      },
      { type: 'url', name: 'website', label: 'Website', autocomplete: 'url' },
      { type: 'search', name: 'query', label: 'Find a topic' },
      {
        type: 'number',
        name: 'seats',
        label: 'Seats needed',
        min: 1,
        max: 8,
        step: 1,
      },
    ],
  },
  {
    legend: 'Label styles',
    fields: [
      {
        type: 'text',
        name: 'preferred-name',
        label: 'Preferred name',
        label_style: 'floating',
        autocomplete: 'nickname',
        placeholder: 'For example, Alex',
        help: 'Enter the name you would like on your workshop badge.',
      },
      {
        type: 'select',
        name: 'session-location',
        label: 'Session location',
        label_style: 'contained',
        options: locationOptions,
      },
    ],
  },
  {
    legend: 'Dates and times',
    fields: [
      { type: 'date', name: 'start-date', label: 'Start date' },
      { type: 'time', name: 'start-time', label: 'Start time' },
      {
        type: 'datetime-local',
        name: 'arrival',
        label: 'Local arrival date and time',
      },
      { type: 'month', name: 'session-month', label: 'Session month' },
      { type: 'week', name: 'session-week', label: 'Session week' },
    ],
  },
  {
    legend: 'Choices',
    fields: [
      {
        type: 'checkbox',
        name: 'newsletter',
        label: 'Send me the newsletter',
        checked: true,
      },
      {
        type: 'switch',
        name: 'reminders',
        label: 'Enable reminders',
        checked: true,
      },
      {
        type: 'checkboxes',
        name: 'topics',
        label: 'Workshop topics',
        options: [
          { value: 'repair', label: 'Book repair', checked: true },
          { value: 'print', label: 'Printmaking' },
          { value: 'archives', label: 'Community archives', disabled: true },
        ],
      },
      {
        type: 'radios',
        name: 'time-preference',
        label: 'Preferred time',
        options: [
          { value: 'morning', label: 'Morning', checked: true },
          { value: 'afternoon', label: 'Afternoon' },
        ],
      },
      {
        type: 'radios',
        style: 'tiles',
        name: 'visit-type',
        label: 'Visit type',
        options: [
          {
            value: 'guided',
            label: 'Guided visit',
            description: 'Join a member of staff for a tour.',
            checked: true,
          },
          {
            value: 'independent',
            label: 'Independent visit',
            description: 'Explore at your own pace.',
          },
        ],
      },
      {
        type: 'select',
        name: 'location',
        label: 'Workshop location',
        options: locationOptions,
      },
      {
        type: 'select',
        name: 'program',
        label: 'Program',
        options: [
          { value: 'drawing', label: 'Drawing', group: 'Art' },
          { value: 'painting', label: 'Painting', group: 'Art' },
          { value: 'poetry', label: 'Poetry', group: 'Writing' },
        ],
      },
      {
        type: 'select',
        name: 'materials',
        label: 'Materials',
        multiple: true,
        options: [
          { value: 'paper', label: 'Paper', selected: true },
          { value: 'pens', label: 'Pens' },
          { value: 'ink', label: 'Ink' },
        ],
      },
    ],
  },
  {
    legend: 'Searchable fields',
    fields: [
      {
        type: 'tags',
        name: 'interests',
        label: 'Interests',
        help: 'Add a tag or choose a suggestion.',
        value: 'Printmaking,Bookbinding,Typography',
        options: inputExamples.tags,
      },
      {
        type: 'select',
        name: 'workshop',
        label: 'Workshop',
        searchable: true,
        options: [
          { value: '', label: 'Choose a workshop', selected: true },
          { value: 'bookbinding', label: 'Bookbinding', group: 'Book arts' },
          { value: 'paper-repair', label: 'Paper repair', group: 'Book arts' },
          { value: 'typesetting', label: 'Typesetting', group: 'Book arts' },
          {
            value: 'screen-printing',
            label: 'Screen printing',
            group: 'Print',
          },
          { value: 'letterpress', label: 'Letterpress', group: 'Print' },
          { value: 'linocut', label: 'Linocut', group: 'Print' },
          { value: 'photo', label: 'Photography', group: 'Image making' },
          { value: 'drawing', label: 'Drawing', group: 'Image making' },
          { value: 'watercolor', label: 'Watercolor', group: 'Image making' },
        ],
      },
      {
        type: 'select',
        name: 'tools',
        label: 'Tools',
        searchable: true,
        multiple: true,
        options: [
          { value: 'paper', label: 'Paper', selected: true },
          { value: 'thread', label: 'Linen thread', selected: true },
          { value: 'ink', label: 'Ink' },
          { value: 'brush', label: 'Brush' },
        ],
      },
      {
        type: 'select',
        name: 'contact-person',
        label: 'Workshop contact',
        help: 'Search by name or role.',
        searchable: true,
        options: inputExamples.contacts,
      },
    ],
  },
  {
    legend: 'More inputs',
    fields: [
      {
        type: 'range',
        name: 'experience',
        label: 'Experience',
        min: 0,
        max: 10,
        step: 1,
        value: 5,
      },
      {
        type: 'color',
        name: 'badge-color',
        label: 'Badge color',
        value: '#267fa2',
      },
      {
        type: 'file',
        name: 'images',
        label: 'Upload images',
        accept: 'image/*',
        multiple: true,
      },
    ],
  },
  {
    legend: 'Long text',
    fields: [
      {
        type: 'textarea',
        name: 'access-needs',
        label: 'Access needs',
        rows: 4,
        help: 'Tell us how we can make the workshop accessible to you.',
      },
    ],
  },
  {
    legend: 'Field states',
    fields: [
      {
        type: 'text',
        name: 'contact',
        label: 'Contact person',
        required: true,
      },
      {
        type: 'text',
        name: 'registration-status',
        label: 'Registration status',
        value: 'Pending',
        disabled: true,
      },
      {
        type: 'text',
        name: 'reference',
        label: 'Reference number',
        value: 'WS-204',
        readonly: true,
      },
      {
        type: 'text',
        name: 'organization',
        label: 'Organization',
        placeholder: 'For example, a local library',
        autocomplete: 'organization',
      },
    ],
  },
];

const validationErrors = [
  {
    type: 'text',
    name: 'registration-code',
    label: 'Registration code',
    value: '204',
    error: 'Enter the four-digit code from your invitation.',
  },
  {
    type: 'email',
    name: 'confirmation-email',
    label: 'Confirmation email',
    value: 'guest@example',
    error:
      'Use an email address with a full domain, such as guest@example.org.',
  },
];

function renderField(field, idPrefix) {
  return formInputTwig({
    form_input__required_label: fixture.forms__required_label,
    ...Object.fromEntries(
      Object.entries(field).map(([key, value]) => [
        `form_input__${key}`,
        value,
      ]),
    ),
    ...(idPrefix && {
      form_input__id: idPrefix + field.name,
      ...(field.type === 'password' && {
        form_input__show_password_toggle: true,
      }),
    }),
  });
}

function renderFieldset({ legend, fields, after = '' }, idPrefix) {
  return fieldsetTwig({
    legend: { title: legend },
    children:
      fields.map((field) => renderField(field, idPrefix)).join('') + after,
  });
}

function renderFormatWarning(idPrefix) {
  const fieldId = idPrefix + 'reference-format';
  const messageId = fieldId + '--warning';

  return formElementTwig({
    label: formLabelTwig({
      title: 'Workshop reference',
      form_label__attributes: { for: fieldId },
    }),
    label_display: 'before',
    children: inputTwig({
      input__attributes: {
        id: fieldId,
        name: fieldId,
        type: 'text',
        value: 'ws 204',
        'aria-describedby': messageId,
      },
    }),
    description: {
      content: 'Format warning. The preferred format is WS-204.',
      attributes: { id: messageId, class: ['form-item--warning-message'] },
    },
    description_display: 'after',
  });
}

function renderAction(text, type, variant) {
  return ctaTwig({
    cta__element: 'button',
    cta__button_type: type,
    cta__modifiers: [variant],
    cta__text: text,
  });
}

function renderKitchenSink({ showErrorSummary, idPrefix = '' }) {
  const id = idPrefix + headingId;
  const title =
    {
      'texture-': 'Kitchen Sink Form on a texture',
      'gradient-': 'Kitchen Sink Form on a gradient',
    }[idPrefix] ?? 'The Kitchen Sink Form';
  const heading = `<h2 id="${id}">${title}</h2>`;
  const summary = showErrorSummary
    ? errorSummaryTwig({
        error_summary__id: idPrefix + 'kitchen-sink-errors',
        ...(idPrefix && { error_summary__autofocus: false }),
        error_summary__items: validationErrors.map(({ name, error }) => ({
          message: error,
          target: idPrefix + name,
        })),
      })
    : '';
  const fields = fieldsets
    .map((fieldset) => renderFieldset(fieldset, idPrefix))
    .join('');
  const validation = renderFieldset(
    {
      legend: 'Validation messages',
      fields: validationErrors,
      after: renderFormatWarning(idPrefix),
    },
    idPrefix,
  );
  const actions = [
    renderAction('Submit', 'submit', 'primary'),
    renderAction('Reset', 'reset', 'secondary'),
    renderAction('Review fields', 'button', 'link'),
  ];
  return formsTwig({
    ...fixture,
    forms__attributes: { method: 'post', 'aria-labelledby': id },
    forms__fields_content:
      heading + summary + fields + validation + actions.join(' '),
  });
}

function renderKitchenSinkOnBackgrounds({
  theme: themeName,
  width,
  showErrorSummary,
}) {
  return ['texture', 'gradient']
    .map((background) => {
      const gradient = background === 'gradient';
      return containerTwig({
        container__id: `kitchen-sink-${background}`,
        container__colorway: themeName,
        container__colorway__variation: gradient ? 'dark' : 'light',
        container__gradient: gradient,
        container__texture: gradient ? null : 'waves',
        container__style: 'contained',
        container__show_background: true,
        container__width: width,
        container__content:
          searchTwig({
            search__landmark_label: `Site search on ${background === 'texture' ? 'a texture' : 'a gradient'}`,
            search__placeholder: 'Search resources…',
          }) +
          renderKitchenSink({ showErrorSummary, idPrefix: `${background}-` }),
      });
    })
    .join('');
}

export default {
  title: 'Components/Forms/Kitchen Sink Form',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        {
          name: 'Components/Forms/Kitchen Sink Form: Error Summary',
          args: { showErrorSummary: true },
        },
      ],
    },
  },
  render: renderTwig(withStorybookContainer(renderKitchenSink)),
  args: { ...width.args, ...theme.args, showErrorSummary: false },
  argTypes: {
    ...width.argTypes,
    ...theme.argTypes,
    showErrorSummary: {
      name: 'Kitchen Sink Form Error Summary',
      control: 'boolean',
      table: { category: 'Behavior' },
    },
  },
};

export const KitchenSinkForm = {
  loaders: [loadFormInputIcons],
};

export const KitchenSinkOnBackgrounds = {
  name: 'Kitchen sink on backgrounds',
  loaders: [loadFormInputIcons],
  render: renderTwig(renderKitchenSinkOnBackgrounds),
  args: { showErrorSummary: true },
  parameters: {
    controls: { exclude: ['themeVariation'] },
    percy: { additionalSnapshots: [] },
  },
};
