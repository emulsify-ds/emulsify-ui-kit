/**
 * @file Documents Forms in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Forms supplies a native wrapper and shared control styles. The Kitchen Sink Form story demonstrates the controls together in a named form. Use Form Input to render an individual field or choice group. Use Search for a dedicated search landmark.

Use [Error Summary](./?path=/docs/components-forms-error-summary--docs) at the top of a form returned with validation errors. Keep each field’s error and link to it from the summary.

### When to use

- Group fields and a submit button for a task such as registering for an event.
- Wrap an existing set of labelled controls that need the kit's shared form styling.

### When not to use

- Use Form Input to add one field or choice group to an existing form.
- Use Search for a dedicated query form with a named search landmark.

## Anatomy & composition

The form wraps existing fields and actions in the \`forms__fields_content\` slot. Use a fieldset with a legend for related controls and a CTA with the submit type for the primary action.

The slot keeps the formatting of the supplied field and action markup.

## Variants

The Kitchen Sink covers text and date inputs, checkboxes, a switch, radio buttons, choice tiles, single and multiple selects, a range, a color swatch, files, and a textarea. It includes required, disabled, read-only, placeholder, and help states. The Validation messages fieldset previews two supplied errors and an advisory formatting warning. Open a Form Inputs story to compare individual controls and states.

The Label styles fieldset shows a floating text label and a contained select label. Use Form Input’s Label Style control to compare these treatments with the above-label layout. Keep a consistent label treatment within a group of related fields.

Turn on **Kitchen Sink Form Error Summary** to preview the form after a failed submission. Its two links move focus to the fields in the Validation messages group.

## Accessibility

Connect each label to its field with matching \`for\` and \`id\` values. Mark required fields with \`required\` and a visible indicator. The required tag uses wording and a red-tinted outline so it stands out before validation. Use \`aria-describedby\` to reference the description and any inline error. Mark invalid fields with \`aria-invalid="true"\` and explain how to fix the error. Keep browser keyboard support for every native control.

Keep DOM order aligned with the visual layout. Tab moves between controls and the browser implements keys for native controls. Use a fieldset and legend to name a related group. When enhanced validation is unavailable, submit to a server route that returns the entered values, validates the request, and explains each error.

After someone changes and leaves an invalid field, the browser can apply an error color and a thicker inset border through \`:user-invalid\`. Server errors use the shared circle-exclamation icon beside the message. Advisory warnings keep the triangle icon and describe an accepted value that could be improved. Associate the message through \`aria-describedby\` and reserve \`aria-invalid\` for errors.

### Testing checklist

- Use the keyboard to use Tab and Shift+Tab through each field and use the native keys for changing values and submitting.
- With a screen reader, verify labels, legends, required states, descriptions, and error messages.
- At 400% zoom, check wrapping and make sure every input, error, and button remains visible.
- Check contrast for text, boundaries, error states, and focus indicators in light and dark variations.
- Leave an edited email field with an invalid value and check the thicker border. Check that an untouched required field keeps its normal appearance.
- Submit an invalid value with JavaScript enabled and disabled. Confirm errors remain associated with the field and previously entered values are retained.

## Content guidelines

Use specific labels and concise help. Tell people which values are expected before submission and explain how to fix each validation error.

## Integration

Pass slot variables by name when including this component (\`forms__fields_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots.

Put extra help alongside the relevant field. Keep the field label and any instructions required to complete the field visible. [Disclosure](./?path=/docs/components-disclosure--docs)

\`\`\`twig
{% set fields_with_help %}
  {{ reference_field }}
  {{ include('emulsify-ui-kit:disclosure', {
    disclosure__summary: reference_help_label,
    disclosure__body_content: reference_help,
  }, with_context: false) }}
  {{ rendered_actions }}
{% endset %}
{{ include('emulsify-ui-kit:forms', {
  forms__attributes: { method: 'post', action: form_action },
  forms__fields_content: fields_with_help,
}, with_context: false) }}
\`\`\`

The CMS supplies the message and decides when it appears. For an inline advisory, add \`form-item--warning-message\` to the field description in \`description.attributes.class\`, or render the class on your own message element. Give the message an ID and include it in the field’s \`aria-describedby\`. For a blocking error, pass the message as \`errors\` to the field partial or as \`form_input__error\` to Form Input.

The CLI's default install copies Forms with its nested [experimental Form Input](./?path=/docs/components-forms-form-inputs--docs) and Search directories. It installs \`@github/combobox-nav\` for the Form Input behavior. The \`forms/form-input\` and \`forms/search\` entries also support individual install commands.

### Drupal

In a \`form.html.twig\` override, pass the caller's attributes and the rendered Form API children. The children retain hidden fields and field-level information.

\`\`\`twig
{{ include('emulsify-ui-kit:forms', {
  forms__attributes: attributes.toArray(),
  forms__fields_content: children,
}, with_context: false) }}
\`\`\`

A Drupal \`input.html.twig\` override passes the attributes and children to the input partial.

\`\`\`twig
{{ include('@components/forms/_input.twig', {
  input__attributes: attributes.toArray(),
  children: children,
}, with_context: false) }}
\`\`\`

Apply the same wiring when including the other partials.

The input partial adds \`js-forms__range\` and \`js-forms__file\` to range and file inputs. Attach \`core/components.my_theme--forms\` when using those partials directly, using the installed theme's machine name. The behavior updates the range fill and visible value and highlights the file field during a file drag. Native selection and drop handle the files. Reset synchronizes the range display with the restored value.

| Partial | Map the Drupal attributes to |
| --- | --- |
| \`_form-element.twig\` | \`form_element__attributes: attributes.toArray()\` |
| \`_form-label.twig\` | \`form_label__attributes: attributes.toArray()\` |
| \`_fieldset.twig\` | \`fieldset__attributes: attributes.toArray()\` |
| \`_checkboxes.twig\` | \`checkboxes__attributes: attributes.toArray()\` |
| \`_radios.twig\` | \`radios__attributes: attributes.toArray()\` |
| \`_select-element.twig\` | \`select__attributes: attributes.toArray()\` |
| \`_textarea.twig\` | \`textarea__attributes: attributes.toArray()\` and \`textarea__wrapper_attributes: wrapper_attributes.toArray()\` |
| \`_multi-value.twig\` | \`multi_value__attributes: attributes.toArray()\` when you have wrapper attributes |

Forward the other variables the partial uses, such as \`label\`, \`description\`, and \`errors\`, as data. Convert nested attribute objects on descriptions and legends to plain maps too. Drupal's \`#description\` associates the input with its description. For a custom inline error ID, pass a plain map in \`error_attributes\` and append its ID to the input's \`aria-describedby\`.

A \`form-element.html.twig\` override can pass the field markup and normalize the nested description attributes before including the partial.

\`\`\`twig
{{ include('@components/forms/_form-element.twig', {
  form_element__attributes: attributes.toArray(),
  children: children,
  label: label|render,
  label_display: label_display,
  prefix: prefix,
  suffix: suffix,
  description: description ? {
    content: description.content|render,
    'attributes': description.attributes ? description.attributes.toArray() : {},
  } : null,
  description_display: description_display,
  errors: errors,
}, with_context: false) }}
\`\`\`

For a \`form-element-label.html.twig\` override, pass the translated required notice along with the label's own attributes.

\`\`\`twig
{{ include('@components/forms/_form-label.twig', {
  title: title,
  title_display: title_display,
  required: required,
  form_label__attributes: attributes.toArray(),
  forms__required_label: '(required)'|t,
}, with_context: false) }}
\`\`\`

Add \`form-item--tiles\` to a choice-group wrapper to use the tile layout. A switch uses a labelled checkbox with the \`switch\` attribute and \`role="switch"\`. Keep the field name, checked state, and native checkbox submission behavior.

### WordPress

Render named fields through Form Input in Timber or standalone Twig. Pass the fields and actions into Forms with a plain attribute map. Add server-side validation and any required hidden fields or nonce in the consuming theme.

Load the behavior shim before the built Forms script to enable range feedback and the file drag highlight.

\`\`\`twig
{{ include('emulsify-ui-kit:forms', {
  forms__attributes: { method: 'post', action: form_action },
  forms__fields_content: rendered_fields,
}, with_context: false) }}
\`\`\`

When rendering field partials directly, give each one a plain attribute map. For the label and fieldset partials, pass \`forms__required_label\` as \`__('(required)', 'textdomain')\`.

## Theming

Text fields, textareas, selects, and choices use the active colorway's \`--clr-field\` fill. Range tracks, file controls, and color swatch surrounds use it too. The fill advances to \`--clr-field-2\` inside a raised surface such as a contained section, an Offcanvas dialog, or a choice tile. Disabled text fields use the colorway background and secondary text. Single-line text, date, and time fields share a 48px minimum height with labels above. An integrated label and its 40px input row share one frame. Labels use regular-weight caption type. Checkboxes and radios draw a compact 20px shape inside a 44px input. The switch draws a compact track inside the same target, and the thumb's position and mark show its state. Set \`--forms-control-border\` to override the default boundary. Keep at least 3:1 contrast against the field fill and adjacent surface.

Date and time fields use the active Container palette for their surface and the controls the browser exposes to CSS. They pass the colorway's light or dark scheme to the browser, which determines the native popup's appearance. Single selects get a themed picker with padded options, group dividers, and trailing checkmarks where \`appearance: base-select\` is supported. Sized and multiple selects remain native with their own list spacing.

The field fill deepens on hover. Errors have a thicker validation edge. Keyboard focus shows a solid ring immediately. Its offset eases outward when motion is allowed and reaches its final position immediately under reduced motion. Choice marks, switch thumb, tiles and range thumb follow the same preference. With reduced motion, inline errors fade in without sliding and the themed picker fades without scaling. The stylesheet recognizes Drupal's \`.form-item\`, \`.description\`, and error classes.

Structure keeps visible control boundaries, choice marks and field states, native pickers, and usable keyboard focus and target sizes.

${componentStyling('forms')}

## Changes from 1.x

Install Forms and build \`forms.scss\` for the shared styles. The Kitchen Sink and Form Inputs stories replace the earlier field example templates. Existing Drupal field partial paths stay available.
`,
  },
};
