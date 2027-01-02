/**
 * @file Presents Error Summary examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';

import { argsFromSchema } from '../../../util/argsFromSchema.js';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../../util/storybookContainer.js';
import { createContainerWidthControls } from '../../../util/storybookContainerControls.js';
import { loadFormInputIcons } from '../../../util/storybookFormInputIcons.js';
import schema from './error-summary.component.yml';
import docs from './error-summary.docs.js';
import template from './error-summary.twig';
import './error-summary.js';

const componentName = 'Error Summary';
const width = createContainerWidthControls({
  componentName,
  defaultWidth: 'narrow',
});
const fixture = argsFromSchema(schema.props);

// The kit adds enhanced fields. In a theme, every link still has a target.
const [example] = Object.values(
  import.meta.glob(
    '/src/storybook/examples/components/error-summary.component.js',
    { eager: true },
  ),
);

function nativeForm(items) {
  const [email, session, topics] = items;
  return `<form aria-label="Workshop registration" method="dialog">
    <p><label for="${email.target}">Email address</label>
      <input id="${email.target}" type="email" autocomplete="email" value="reader@example" required aria-invalid="true" aria-describedby="${email.target}-error">
      <span id="${email.target}-error">${email.message}</span></p>
    <fieldset id="${session.target}" aria-describedby="${session.target}-error">
      <legend>Workshop session</legend>
      <label><input type="radio" name="session" value="morning" required> Morning</label>
      <label><input type="radio" name="session" value="afternoon" required> Afternoon</label>
      <p id="${session.target}-error">${session.message}</p>
    </fieldset>
    <p><label for="${topics.target}">Topics</label>
      <input id="${topics.target}" required aria-invalid="true" aria-describedby="${topics.target}-error">
      <span id="${topics.target}-error">${topics.message}</span></p>
    <button type="submit">Save registration</button>
  </form>`;
}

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
  const form = example?.registrationForm ?? nativeForm;
  return summary + form(fixture.error_summary__items);
}

export default {
  title: 'Components/Forms/Error Summary',
  tags: ['autodocs', 'experimental'],
  parameters: { docs },
  render: renderTwig(withStorybookContainer(renderPreview), {
    context: storybookContainerContext,
  }),
  args: {
    ...width.args,
    error_summary__heading: fixture.error_summary__heading,
    error_summary__text: 'Review these fields to complete your registration.',
    error_summary__autofocus: fixture.error_summary__autofocus,
  },
  argTypes: {
    ...width.argTypes,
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
