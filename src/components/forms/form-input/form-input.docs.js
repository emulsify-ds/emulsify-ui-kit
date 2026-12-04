/**
 * @file Documents Form Input in Storybook.
 */

export default {
  description: {
    component: `
## Overview

Form Input renders a labelled native control or choice group. Use Forms to place controls and actions in a form that can submit. Browse each field family in the Form Inputs stories.

## Anatomy & composition

The wrapper contains the input, its label or legend, and any help text or error message. Email, password, telephone, URL, search, and number fields have a decorative icon at the start of the input. Checkboxes and switches place their label after the control.

## Variants

Choose a text, date, time, or other native input type with \`form_input__type\`. In Storybook, use Input Type in Textfield, Checkbox, and Radio to switch between related variants. Textarea and Select also use the shared outline. Checkboxes and radios use a fieldset. Use \`form_input__style: 'tiles'\` to give their choices bordered tiles with optional descriptions. The switch uses a native checkbox with a labelled switch role, and the thumb and its icon communicate state.

Use Label Style in Textfield, Textarea, and Select to compare label placement, or pass \`form_input__label_style\` in a template.

- **Above** places the label above the field. Use it for dense or complex forms.
- **Contained** keeps the label at the top inside the outline for text fields, textareas, date and time fields, and selects.
- **Floating** lowers the label in an empty, unfocused text field or textarea. Focus or an entered value moves it to the top. When browser support for the empty-state selector is unavailable, the label sits at the top.

The floating and contained layouts share the same tinted surface and keyboard focus treatment as the standard field. Choose a consistent layout for related fields, use a real visible label, and put essential instructions in persistent help below the field. [Mantine input examples](https://ui.mantine.dev/category/inputs/) · [Carbon form guidelines](https://www.carbondesignsystem.com/building-blocks/core/components/form/guidelines)

## Accessibility

Always provide a label. A hidden label or legend remains available to assistive technology. Supply a unique ID or a unique name for each field. Form Input associates help and errors with the control and marks server errors with \`aria-invalid\`. Read-only values remain part of a native submission. Validate submissions on the server, including the number of selected items in required checkbox groups.

### Testing checklist

- Check that the label, help, and any error are announced with the control.
- Check that the input type icon stays visible in high-contrast themes and is skipped by assistive technology.
- Check floating labels on empty, focused, and filled fields. A long label should wrap without covering the input text.
- Confirm that Tab reaches enabled controls, and that native keys operate switches, selects, ranges, and radio groups.
- Check visible focus, dark themes, forced colors, and reflow at 400% zoom.

## Content guidelines

Use a short label and explain requirements in help text. Tell people how to correct each error.

## Integration

Install Forms for the shared partials and styles. Supply options as plain maps with \`value\` and \`label\`. Use \`selected\` for a select, \`checked\` for a choice group, and \`disabled\` for an unavailable option. In a select, give options the same \`group\` to create an optgroup. A boolean \`true\` checks a single checkbox or switch by default.

### Drupal

Keep Form API markup and behavior when overriding Drupal templates. Use the shared Forms partials for those overrides. When composing a plain form through SDCs, pass translated labels and native field names to Form Input and render the fields in the Forms slot.

### WordPress

Pass Form Input its props from Timber and render it inside a Forms wrapper. With the Emulsify WordPress 2.0.0 parent theme, register Forms as a component root. Supply the field name expected by the submission handler. Use the same props in standalone Twig. [WordPress setup](https://github.com/emulsify-ds/emulsify-ui-kit#use-the-emulsify-cli)

\`\`\`twig
{{ include('my_theme:form-input', {
  form_input__type: 'email',
  form_input__name: 'email',
  form_input__label: email_label,
  form_input__autocomplete: 'email',
  form_input__required: true,
}, with_context: false) }}
\`\`\`

## Theming

The field inherits color roles, color scheme, and \`--forms-control-border\` from Forms. The CSS draws the focus accent, choice marks, switch, picker, and range feedback. Reduced motion keeps the final states, colors, and fades.

## Changes from 1.x

Form Input is new in 2.0.
`,
  },
};
