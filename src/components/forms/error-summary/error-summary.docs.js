/**
 * @file Documents Error Summary in Storybook.
 */

import { componentStyling } from '../../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Error Summary lists the problems to fix after a failed form submission. Each message links to its field. Use Form Input to show the same error beside its control and Forms to group fields and actions. [Form Input](./?path=/docs/components-forms-form-inputs--docs) · [Forms](./?path=/docs/components-forms-kitchen-sink-form--docs)

### When to use

- Return a form with one or more validation errors and help people move directly to the inputs that need attention.

### When not to use

- Use Form Input for feedback shown beside a field while someone is filling it out.
- Use Status for platform messages such as a save confirmation or a failure unrelated to a particular control.

## Anatomy & composition

Place the summary before the form controls. It has a heading and error icon, an optional plain-text introduction, and a list of links. Pass one \`{ message, target }\` per error in \`error_summary__items\`. Use the control or group ID as \`target\` without the leading hash. Give each rendered summary a unique \`error_summary__id\`.

## Variants

Choose the heading level to fit the page outline. Automatic focus is on by default. Set \`error_summary__focus: false\` when another part of the integration already directs focus after submission.

## Accessibility

The heading names the region. With JavaScript, the first eligible summary takes focus when the page loads or a new summary arrives with an AJAX response. Activating a link moves focus to the field or the first available control in its group and brings the label or legend into view. Without JavaScript, the links still navigate to their fragments. The region uses focus to draw attention to the errors.

Keep inline errors next to their fields. Associate messages with the controls using \`aria-describedby\` and mark invalid controls with \`aria-invalid\`. Prefix the returned document title with \`Error: \` in the integration when validation fails. [GOV.UK Error Summary](https://design-system.service.gov.uk/components/error-summary/)

### Testing checklist

- Submit invalid values and check that the summary receives visible focus. Tab to each link and activate it with Enter.
- Confirm the focused control and its label or legend are visible. Test choice groups and any enhanced input.
- With a screen reader, check the region name, the links, and the error and label after following each link.
- Check fragment links with JavaScript disabled. Check reflow at 400% zoom and visibility in dark themes and forced colors.

## Content guidelines

Keep “There is a problem” or its translated equivalent as the heading. Use the same actionable wording in the summary and inline message, such as “Enter your email address.” List errors in form order. Preserve submitted values so people can make corrections.

## Integration

Build the errors after server validation, using the IDs that actually render on the page. Render the summary with the returned form and preserve any messages unrelated to its validation.

### Drupal

In a form template, render the SDC before the form’s children. Pass the validation errors and field IDs from preprocess. Use the installed theme’s component ID and translate the heading in the theme.

### WordPress

Validate server-side, then pass a list of plain error messages and matching field IDs to the Timber context. Translate labels in PHP with the theme’s text domain. Supply the same messages to the inline errors and set the page title in the response. If a plugin such as Gravity Forms already provides its own summary, use the plugin’s summary for that form.

\`\`\`php
$context = Timber::context();
$context['error_summary_heading'] = __( 'There is a problem', 'my-theme' );
$context['registration_errors'] = $registration_errors;
Timber::render( 'registration.twig', $context );
\`\`\`

\`\`\`twig
{% include 'emulsify-ui-kit:error-summary' with {
  error_summary__id: 'registration-errors',
  error_summary__heading: error_summary_heading,
  error_summary__items: registration_errors,
} only %}
\`\`\`

## Theming

The summary uses the layer surface and its text and link roles. The error accent and icon identify the status. Check the links and the focus indicator when changing the surrounding theme.

${componentStyling('error-summary')}

## Changes from 1.x

New in 2.0.
`,
  },
};
