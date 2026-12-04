/**
 * @file Documents Form Input in Storybook.
 */

export default {
  description: {
    component: `
## Overview

Form Input renders a labeled native control or choice group. Use Forms to place controls and actions in a form that can submit.

## Anatomy & composition

The wrapper contains the input, its label or legend, and any help text or error message. Checkboxes and switches place their label after the control.

## Variants

Choose the input type with \`form_input__type\`. Use \`form_input__style: 'tiles'\` to give checkbox or radio choices bordered tiles with optional descriptions.

## Accessibility

Always provide a label. A hidden label or legend remains available to assistive technology. Supply a unique ID or a unique name for each field. Form Input associates help and errors with the control. Validate submissions on the server, including required checkbox groups.

### Testing checklist

- Check that the label, help, and any error are announced with the control.
- Confirm that Tab reaches enabled controls, and that native keys operate switches, selects, ranges, and radio groups.
- Check visible focus, dark themes, forced colors, and reflow at 400% zoom.

## Content guidelines

Use a short label and explain requirements in help text. Tell people how to correct each error.

## Integration

Install Forms for the shared partials and styles. Supply options as plain maps with a value and label. Use selected for a select, checked for a choice group, and disabled for an unavailable option.

### Drupal

Keep Form API markup and behavior when overriding Drupal templates. Use the shared Forms partials for those overrides.

### WordPress

Pass Form Input its props from Timber and render it inside a Forms wrapper. Supply the field name expected by the submission handler.

## Theming

The field inherits color roles and the control border hook from Forms.

## Changes from 1.x

Form Input is new in 2.0.
`,
  },
};
