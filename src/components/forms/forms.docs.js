/**
 * @file Documents Forms in Storybook.
 */

export default {
  description: {
    component: `
## Overview

Forms supplies the native wrapper and styles for labelled inputs, text areas, select menus, checkboxes, and radios.

## Anatomy & composition

The form wraps existing fields and actions in the \`forms__fields_content\` slot. Use a fieldset with a legend for related controls and a CTA with the submit type for the primary action.

## Variants

Use Field Type in the Forms story to preview Text Fields with inline help and an error, Checkboxes, Radio Buttons, or Select.

## Accessibility

Connect each label to its field with matching \`for\` and \`id\` values. Mark required fields with \`required\` and a visible indicator. Use \`aria-describedby\` to reference the description and any inline error. Mark invalid fields with \`aria-invalid="true"\` and explain how to fix the error. Keep browser keyboard support for every native control.

Keep DOM order aligned with the visual layout. Tab moves between controls and the browser implements keys for native controls. Use a fieldset and legend to name a related group. When enhanced validation is unavailable, submit to a server route that returns the entered values, validates the request, and explains each error.

After someone changes and leaves an invalid field, the browser can apply the error color and a thicker inset border through \`:user-invalid\`. Server error states use the same cue. The browser or server supplies the error message on submission.

### Testing checklist

- Use the keyboard to use Tab and Shift+Tab through each field and use the native keys for changing values and submitting.
- With a screen reader, verify labels, legends, required states, descriptions, and error messages.
- At 400% zoom, check wrapping and make sure every input, error, and button remains visible.
- Check contrast for text, boundaries, error states, and focus indicators in light and dark themes.
- Leave an edited email field with an invalid value and check the thicker border. Check that an untouched required field keeps its normal appearance.
- Submit an invalid value with JavaScript enabled and disabled. Confirm errors remain associated with the field and previously entered values are retained.

## Content guidelines

Use specific labels and concise help. Tell people which values are expected before submission and explain how to fix each validation error.

## Integration

Pass slot variables by name when including this component (\`forms__fields_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots.

### Drupal

Pass the CMS attribute map with \`forms__attributes: attributes.toArray()\` and isolate the component's context with \`with_context: false\`.

Retain Drupal Form API attributes, hidden fields, and rendered children. For example, a Drupal \`input.html.twig\` override passes the map and the children explicitly.

\`\`\`twig
{{ include('@components/forms/_input.twig', {
  input__attributes: attributes.toArray(),
  children: children,
}, with_context: false) }}
\`\`\`

Apply the same wiring when including the other partials.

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

### WordPress

Prepare named controls, matching descriptions, and the submit action in a Timber block. Pass the rendered fields into the slot, along with a plain attribute map. Add server-side validation and any required hidden fields or nonce in the consuming theme.

\`\`\`twig
{{ include('emulsify-ui-kit:forms', {
  forms__attributes: { method: 'post', action: form_action },
  forms__fields_content: rendered_fields,
}, with_context: false) }}
\`\`\`

When rendering field partials directly, give each one a plain attribute map. For the label and fieldset partials, pass \`forms__required_label\` as \`__('(required)', 'textdomain')\`.

## Theming

Controls inherit the active theme's body, background, link, and focus roles. The Forms stylesheet also recognizes Drupal's \`.form-item\`, \`.description\`, and error classes.

## Changes from 1.x

Install the Forms component and build \`forms.scss\` for all five field style groups. The Forms story maintains the demo data that previously lived in \`forms.yml\`.
`,
  },
};
