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

Choose the heading level to fit the page outline. Automatic focus is on by default. Set \`error_summary__autofocus: false\` when another part of the integration already directs focus after submission.

## Accessibility

The heading names the region. With JavaScript, the first eligible summary takes focus when the page loads or a new summary arrives with an AJAX response. Activating a link moves focus to the field or the first available control in its group and brings the label or legend into view. Without JavaScript, the links still navigate to their fragments. The region uses focus to draw attention to the errors.

Keep inline errors next to their fields. Associate messages with the controls using \`aria-describedby\` and mark invalid controls with \`aria-invalid\`. Prefix the returned document title with \`Error: \` in the integration when validation fails. [GOV.UK Error Summary](https://design-system.service.gov.uk/components/error-summary/)

### Testing checklist

- Submit invalid values and check that the summary receives visible focus. Tab to each link and activate it with Enter.
- Confirm the focused control and its label or legend are visible. Test choice groups and any enhanced input.
- With a screen reader, check the region name, the links, and the error and label after following each link.
- Check fragment links with JavaScript disabled. Check reflow at 400% zoom and visibility in dark variations and forced colors.

## Content guidelines

Keep “There is a problem” or its translated equivalent as the heading. Use the same actionable wording in the summary and inline message, such as “Enter your email address.” List errors in form order. Preserve submitted values so people can make corrections.

## Integration

Build the errors after server validation, using the IDs that actually render on the page. Render the summary with the returned form and preserve any messages unrelated to its validation.

### Drupal

Drupal core’s Inline Form Errors adds inline messages and a linked list in Status. On a blank login submit, its English summary reads “2 errors have been found:” followed by a comma-list linking the field titles Username and Password. A single error starts with “1 error has been found:”. When the module is disabled, core sends the individual messages to Status. [Drupal Inline Form Errors handler](https://api.drupal.org/api/drupal/core%21modules%21inline_form_errors%21src%21FormErrorHandler.php/function/FormErrorHandler%3A%3AdisplayErrorMessages/11.x)

For a full HTML response, opt in per form in the theme. This Drupal 11 example adds a final validator to the core login form. It records the errors before core sends them to Messenger. Switching to plain Messenger messages at that point keeps the inline fields that Inline Form Errors already prepared. Form preprocess matches each error to a rendered field ID. The core Status Messages placeholder renders later, so its preprocess can omit the messages already present in Error Summary. Warnings and errors without a matching field stay in Status. [Drupal status placeholder](https://api.drupal.org/api/drupal/core%21lib%21Drupal%21Core%21Render%21Element%21StatusMessages.php/class/StatusMessages/11.x)

Add the following to \`my_theme.theme\`. Change \`my_theme\` to the machine name of the installed theme.

\`\`\`php
<?php

use Drupal\\Component\\Render\\PlainTextOutput;
use Drupal\\Core\\Form\\FormElementHelper;
use Drupal\\Core\\Form\\FormStateInterface;
use Drupal\\Core\\Render\\Element;

/**
 * Adds a final validation handler to the opt-in form.
 */
function my_theme_form_user_login_form_alter(array &$form, FormStateInterface $form_state): void {
  $form['#validate'][] = 'my_theme_capture_login_errors';
}

/**
 * Captures field errors before core enqueues its status messages.
 */
function my_theme_capture_login_errors(array &$form, FormStateInterface $form_state): void {
  $errors = $form_state->getErrors();
  if (!$errors) {
    return;
  }

  // Child elements have already finished processing. This switches the core
  // handler to plain status messages while retaining inline field errors.
  $form['#disable_inline_form_errors'] = TRUE;
  $form['#my_theme_errors'] = $errors;
  $form['#my_theme_existing_errors'] = array_map('strval', \\Drupal::messenger()->messagesByType('error'));
}

/**
 * Prepares the new summary and identifies the notices it replaces.
 */
function my_theme_preprocess_form(array &$variables): void {
  $form = $variables['element'];
  $items = [];
  $linked = [];
  $unlinked = $form['#my_theme_existing_errors'] ?? [];
  foreach ($form['#my_theme_errors'] ?? [] as $name => $error) {
    $field = FormElementHelper::getElementByName($name, $form);
    $target = $field['#attributes']['id'] ?? $field['#id'] ?? '';
    if (!$target || !Element::isVisibleElement($field)) {
      $unlinked[] = (string) $error;
      continue;
    }
    $items[] = ['message' => PlainTextOutput::renderFromHtml((string) $error), 'target' => $target];
    $linked[] = (string) $error;
  }
  if (!$items) {
    return;
  }

  $variables['error_summary'] = [
    'id' => $form['#id'] . '-error-summary',
    'heading' => (string) t('There is a problem'),
    'items' => $items,
  ];
  \\Drupal::request()->attributes->set('my_theme.replaced_form_errors', array_diff($linked, $unlinked));
  \\Drupal::request()->attributes->set('my_theme.has_error_summary', TRUE);
}

/**
 * Omits field notices already represented by the summary.
 */
function my_theme_preprocess_status_messages(array &$variables): void {
  $replaced = \\Drupal::request()->attributes->get('my_theme.replaced_form_errors', []);
  foreach ($variables['message_list']['error'] ?? [] as $key => $error) {
    if (in_array((string) $error, $replaced, TRUE)) {
      unset($variables['message_list']['error'][$key]);
    }
  }
  if (empty($variables['message_list']['error'])) {
    unset($variables['message_list']['error']);
  }
}

/**
 * Prefixes the title of the failed form's HTML response.
 */
function my_theme_preprocess_html(array &$variables): void {
  if (\\Drupal::request()->attributes->get('my_theme.has_error_summary', FALSE)) {
    $variables['head_title']['title'] = t('Error: @title', [
      '@title' => $variables['head_title']['title'],
    ]);
  }
}
\`\`\`

In the theme’s \`form.html.twig\`, render the summary before the children. The summary gets its own attribute object and the form keeps its Form API attributes.

\`\`\`twig
<form{{ attributes }}>
  {% if error_summary %}
    {% with { summary: error_summary, attributes: create_attribute() } only %}
      {{ include('my_theme:error-summary', {
        error_summary__id: summary.id,
        error_summary__heading: summary.heading,
        error_summary__items: summary.items,
        error_summary__attributes: attributes.toArray(),
      }, with_context: false) }}
    {% endwith %}
  {% endif %}
  {{ children }}
</form>
\`\`\`

For a form rebuilt by AJAX, return the summary with the updated form and handle duplicate messages in the same response. The full-page example relies on Drupal’s Status Messages placeholder. On forms with button-specific validation handlers, capture the errors after those handlers finish. Verify that each target ID resolves to the visible control or its group. Keep actions from core validation messages, such as a password reset link, available in the form or beside the affected field.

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

The summary uses the layer surface and its text and link roles. The error accent and icon identify the status. Set \`--error-summary-border-radius\` to round the two corners opposite the inline-start accent. Check the links and the focus indicator when changing the surrounding colorway.

Structure keeps the heading and error icon together, the links spaced, and the focus indicator visible when the summary receives focus.

${componentStyling('error-summary')}

## Changes from 1.x

New in 2.0.
`,
  },
};
