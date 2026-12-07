/**
 * @file Documents List in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

List groups related items in a semantic ordered or unordered list.

### When to use

- Mark a set of related items as an unordered list, such as things to bring to an appointment.
- Number steps when readers must complete them in order.
- Place short, parallel items in a row that wraps when space runs out.

### When not to use

- Use Detail List for labelled facts such as hours, address, and phone number.
- Use Table when readers compare items against the same set of column headings.
- Use Process List for steps with their own headings or dates, or Accordion for expandable sections.

### Choose between Process List, List and Accordion

| Need | Component |
| --- | --- |
| Explain a sequence with individual headings or dates. | Process List |
| Group short items with simple numbers or bullets. | List |
| Let readers expand sections independently. | Accordion |

## Anatomy & composition

Pass strings or item objects containing content. An item can supply a list of children under its \`children.items\` key. Use the \`list__content\` slot for composed list items.

## Variants

Choose \`ol\` for sequences and \`ul\` for groups. The \`plain\` modifier hides markers. The \`inline\` modifier groups items in a wrapping row when space permits.

## Accessibility

Use ordered lists when order matters. Plain and inline lists preserve list semantics for assistive technology. Use a descriptive link label when an item contains a link.

The browser exposes the native list and item structure without JavaScript. Keep related entries at the same level and nest lists only to communicate a relationship. Keyboard focus stays on actionable content inside each item.

### Testing checklist

- Use the keyboard to tab through links or controls in the list and check that focus follows the item order.
- With a screen reader, verify the list type, item count, and nesting, including plain and inline styling.
- At 400% zoom, check marker placement and wrapping for long and nested items.
- Check contrast for item text, markers that convey meaning, and link focus in light and dark themes.

## Content guidelines

Keep items parallel in tone and structure. Use nested lists when child items depend on their parent.

## Integration

Pass slot variables by name when including this component (\`list__content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots.

### Drupal

In a Drupal template, pass the CMS attributes as \`list__attributes: attributes.toArray()\` and isolate the component's context.

Include \`'emulsify-ui-kit:list'\` with an isolated context. Pass \`list__items\` or use the \`list__content\` slot with list items. Use \`@components/list/_list-item.twig\` for composed items.

### WordPress

Pass a plain list or render the items separately into the content slot.

\`\`\`twig
{{ include('emulsify-ui-kit:list', {
  list__items: ingredients,
}, with_context: false) }}
\`\`\`

## Theming

Default lists use the body color role and shared spacing scale. Set \`list__blockname\` to nest a marker-free list within a parent block. Set \`list__base_class\` to rename the list and its nested items and style them in your theme.

${componentStyling('list')}

## Changes from 1.x

Use the singular List directory. Rename \`list__addition_classes\` to \`list__additional_classes\`. Marker styling is scoped to the component, and ordered lists display markers by default.
`,
  },
};
