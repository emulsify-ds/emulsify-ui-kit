/**
 * @file Documents Form Input in Storybook.
 */

import { componentStyling } from '../../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Form Input renders a labelled native control or choice group. Use Forms to place controls and actions in a form that can submit. Browse each field family in the Form Inputs stories.

Use [Error Summary](./?path=/docs/components-forms-error-summary--docs) to link to invalid controls and choice groups after a failed submission. Keep each inline error associated with its field.

### When to use

- Collect a single value with a field that has a label, help text, and an error message.
- Offer a labelled set of choices, such as delivery methods or communication preferences.
- Let people search a long select list, such as a list of office locations.

### When not to use

- Use [Rating](./?path=/docs/components-rating--docs) to show a score or review count. Use Form Input to collect a vote.
- Use Forms to group several fields with submit and reset actions.
- Use Search for a site query with its own search landmark and submit button.

## Anatomy & composition

The wrapper contains the input, its label or legend, and any help text or error message. Email, password, telephone, URL, search, number, date, and time fields have a type icon. Date and time fields share the text field height. When the enhancement attaches, the calendar or clock icon becomes the button that opens the themed picker. Checkboxes and switches place their label after the control.

Tags and searchable selects keep the original named control as the source of submitted values. The enhanced field shows multiple selected values as chips. Searchable options can show a decorative thumbnail beside the label and a description, as in the contact example.

## Variants

Choose a text, date, time, or other native input type with \`form_input__type\`. In Storybook, use Input Type in Textfield, Checkbox, and Radio to switch between related variants. Textarea and Select also use the shared outline. Checkboxes and radios use a fieldset. Use \`form_input__style: 'tiles'\` to give their choices bordered tiles with optional descriptions. The switch uses a native checkbox with a labelled switch role, and the thumb and its icon communicate state.

- **Tags** uses \`form_input__type: 'tags'\` for free entry. Choices populate its datalist. The field submits a comma-separated string, including when JavaScript is disabled.
- **Password reveal** uses \`form_input__show_password_toggle: true\` on a password field. The button becomes available when its behavior attaches. Pass translated names with \`form_input__show_password_label\` and \`form_input__hide_password_label\`. Reset conceals the value again.
- **Searchable Select** uses \`form_input__searchable: true\` on a select. The native single or multiple select is the fallback. Options can include a \`description\` and an \`image_src\`. The native option displays the label and description, and both versions submit its original value.
- **Sortable Chips** are available for Tags and searchable multiple selects. Drag the grip or activate it to reveal Move earlier and Move later. Reordering Tags updates the submitted CSV. Reordering a searchable multiple select changes chip order while the form keeps native option order. Reset restores the field's initial values and chip order.
- **Date and time pickers** enhance Date, Time, and Date and Time in Chromium and Safari. Date uses a compact calendar and selecting a day applies it. Time uses a 24-hour editor with an Apply button. Date and Time combines the calendar and time editor. Click the backdrop to dismiss the enhanced picker. The picker’s click handler supplies the same dismissal in Safari versions that lack \`closedby\`. Firefox uses its native picker. Month and Week use the platform's native field support. Without JavaScript the original inputs stay available for entry and submission.

Use Label Style in Textfield, Textarea, and Select to compare label placement, or pass \`form_input__label_style\` in a template.

- **Above** places the label above the field. Use it for dense or complex forms.
- **Contained** keeps the label at the top inside the outline for text fields, textareas, date and time fields, and selects.
- **Floating** lowers the label in an empty, unfocused text field or textarea. Focus or an entered value moves it to the top. When browser support for the empty-state selector is unavailable, the label sits at the top.

The floating and contained layouts share the same tinted surface and keyboard focus treatment as the standard field. Choose a consistent layout for related fields, use a real visible label, and put essential instructions in persistent help below the field. [Mantine input examples](https://ui.mantine.dev/category/inputs/) · [Carbon form guidelines](https://www.carbondesignsystem.com/building-blocks/core/components/form/guidelines)

### Star ratings

In **Radio**, set **Input Type** to **Stars**. Use one option per whole star, starting with one and increasing in reading order. Translate the legend and each option label. Leave every option unchecked for a first vote. To edit a vote, set \`checked: true\` on just that option.

\`\`\`twig
{{ include('my_theme:form-input', {
  form_input__type: 'radios',
  form_input__style: 'stars',
  form_input__name: 'score',
  form_input__label: 'Your rating',
  form_input__options: [
    { value: 1, label: '1 star' },
    { value: 2, label: '2 stars' },
    { value: 3, label: '3 stars' },
    { value: 4, label: '4 stars' },
    { value: 5, label: '5 stars' },
  ],
}, with_context: false) }}
\`\`\`

Tab enters or leaves the group. Arrow keys change the selection and Space chooses the focused star. The browser submits one value without JavaScript. The site validates and stores votes, computes the average and supplies any structured data.

## Accessibility

Always provide a label. A hidden label or legend remains available to assistive technology. Supply a unique ID or a unique name for each field. Form Input associates help and errors with the control and marks server errors with \`aria-invalid\`. Read-only values remain part of a native submission. Validate submissions on the server, including the number of selected items in required checkbox groups.

In an enhanced field, focus stays on the editable combobox as the arrow keys highlight suggestions. Enter chooses the active option, and Escape closes the suggestions before an enclosing dialog can close. Tab leaves the editor. Each chip has named remove and reorder controls. Move buttons provide a keyboard and single-pointer alternative to dragging, and a polite announcement reports changes. Contact previews treat the complete row as one option. The image is decorative, and the name and role describe the choice.

In the date picker, arrow keys move by day or week, Home and End move within the week, and Page Up and Page Down change the month. Escape, Cancel, and a click on the backdrop dismiss the dialog. The picker returns focus to its button when the browser leaves focus on the page body or inside the closed dialog. The original input keeps its name, date or time format, and native validation. Use its minimum, maximum, and step to constrain values. [WAI-ARIA date picker pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/)

### Testing checklist

- Tab to a star rating and use the arrow keys. Check that the radio names, checked state and focus ring follow the choice. With forced colors, compare the filled stars with the outlines.
- Check that the label, help, and any error are announced with the control.
- Check that the input type icon stays visible in high-contrast themes and is skipped by assistive technology.
- Check floating labels on empty, focused, and filled fields. A long label should wrap without covering the input text.
- Confirm that Tab reaches enabled controls, and that native keys operate switches, selects, ranges, and radio groups.
- On an opt-in password field, use Tab to reach the visibility button and Space or Enter to reveal and conceal the value. Verify that the button retains focus and its accessible name describes the next action.
- With VoiceOver or NVDA, check the label, open state, active suggestion, selection, chip removal and move announcements. Check the contact option's name and role.
- Compare values with and without JavaScript, reset the form, and check Escape in a modal and a pane.
- Open Date, Time, and Date and Time with the keyboard. Choose a value, then try Cancel, Escape, a backdrop click, a constrained value, and reset. On Safari, click the picker button to open it and confirm that focus returns to the button after dismissal. Verify that the original input submits the same format in the native and enhanced views.
- Check visible focus, dark variations, forced colors, and reflow at 400% zoom.

## Content guidelines

Use a short label and explain requirements in help text. Tell people how to correct each error. A decorative circle-exclamation icon marks the error message, and the message text supplies the meaning.

## Integration

Pass wrapper attributes through \`form_input__attributes\`. Use \`form_input__control_attributes\` for extra native attributes such as \`maxlength\`, \`spellcheck: 'false'\` or a data attribute. For a choice group, each checkbox or radio gets the same extra attributes. Control classes keep the component’s behavior hooks.

Use the dedicated props for the control’s ID, name, type and state. Supply any additional \`aria-describedby\` IDs as a space-separated string or list. They follow the field’s own help, error and choice description IDs.

Install Forms for the shared partials and styles. Supply options as plain maps with \`value\` and \`label\`. Use \`selected\` for a select, \`checked\` for a choice group, and \`disabled\` for an unavailable option. In a select, give options the same \`group\` to create an optgroup. Set \`form_input__checked: true\` to check a single checkbox or switch. Use \`form_input__value\` to supply its submission value, which defaults to \`1\`.

The Emulsify CLI installs \`@github/combobox-nav\` at \`^3.0.2\` with Forms or Form Input. The MIT-licensed package handles combobox navigation and has no runtime dependencies, framework peers, or stylesheet. Form Input supplies filtering, rendering, validation feedback, and synchronization with the native input. The Form Input bundle includes the date and time pickers. Deploy the license notice alongside the component.

### Drupal

Keep Form API markup and behavior when overriding Drupal templates. Use the shared Forms partials for those overrides. When composing a plain form through SDCs, pass translated labels and native field names to Form Input and render the fields in the Forms slot.

\`\`\`twig
{{ include('emulsify-ui-kit:form-input', {
  form_input__type: 'text',
  form_input__id: 'contact-name',
  form_input__name: 'contact_name',
  form_input__label: 'Name'|t,
  form_input__control_attributes: { maxlength: 100 },
  form_input__attributes: attributes.toArray(),
}, with_context: false) }}
\`\`\`

Rendering the Form Input SDC attaches its component library, including the date and time enhancement. Translate any custom \`form_input__picker_*_label\` values before passing them to the component. For direct Form API markup, attach \`core/components.my_theme--form-input\` where you add \`js-form-input__combobox\` to a labelled text input with a datalist or to a labelled select. Replace \`my_theme\` with the installed theme's machine name. Keep Drupal autocomplete fields on their existing behavior. Deploy the built Form Input module and stylesheet beside its component metadata in split builds. The module depends on \`core/drupal\` and \`core/once\`. When Drupal AJAX replaces a field, detach the old behavior on unload and attach behaviors to the new markup. Replace the control when changing its option list.

### WordPress

Pass Form Input its props from Timber and render it inside a Forms wrapper. Emulsify WordPress 2.1.0 resolves the nested Form Input component by its short ID. Supply the field name expected by the submission handler. Use the same props in standalone Twig. [WordPress setup](https://github.com/emulsify-ds/emulsify-ui-kit#wordpress)

Load the behavior shim first, then enqueue the built Form Input script as a module on pages with enhanced fields.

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

The field inherits color roles, color scheme, and the \`--forms-background-color\`, \`--forms-border-radius\`, and \`--forms-control-border\` hooks from Forms. In Classic, the text field and combobox use the contextual \`--clr-field\` fill and the suggestions and date and time picker use \`--clr-layer\`. In Air, fields use a solid \`--clr-field-2\` fill and suggestions and pickers use regular glass. Number fields inside the time picker use \`--clr-field-2\` and read \`--forms-padding\`.

In Air and Classic, \`--form-input-inline-size-star\` sets the star size (default \`2rem\`). \`--form-input-color-star\` fills stars through the selected value (\`var(--clr-highlight)\`). \`--form-input-color-star-empty\` draws the remaining outlines (\`var(--clr-border)\`). Each target is at least 40px square. Structure only shows the radio buttons with their labels.

The enhanced date and time picker fades in and out. Air scales it from 96% at the edge nearest its button. Classic slides it 4px. The combobox list fades and scales from 96% in both skins. With reduced motion only the fades run. Native pickers follow the browser’s settings.

Without the skin, structure keeps the visible field boundary, label placement, keyboard focus, and working date picker and searchable select on opaque system-color surfaces.

${componentStyling('form-input')}

## Changes from 1.x

Form Input is new in 2.0.
`,
  },
};
