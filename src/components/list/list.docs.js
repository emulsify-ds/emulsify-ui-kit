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
- Use Text for a list within a longer field of formatted prose.
- Use Process List for steps with their own headings or dates, or Accordion for expandable sections.

### Choose between Process List, List and Accordion

| Need | Component |
| --- | --- |
| Explain a sequence with step headings or dates. | [Process List](./?path=/docs/components-process-list--docs) |
| Group short items in an ordered or unordered list. | List |
| Let readers expand related sections with their own headings. | [Accordion](./?path=/docs/components-accordion--docs) |

## Anatomy & composition

Pass strings or item objects containing content. An item can supply a list of children under its \`children.items\` key. Use the \`list__content\` slot for composed list items.

Rendered item content and the \`list__content\` slot keep their own formatting.

| Markup input | Handling |
| --- | --- |
| \`list__items[].content\` | Markup, not formatted. Pass a render array or sanitized markup marked safe; plain strings are escaped. |

## Variants

Choose \`ol\` for sequences and \`ul\` for groups. The \`plain\` modifier hides markers. The \`inline\` modifier groups items in a wrapping row when space permits.

Use \`list__icon\` to set a shared icon on an unordered list or add \`icon\` to individual items. Each item can override the shared icon. Set \`list__icon_status\` to neutral, info, success, warning, or error. Ordered lists ignore icon settings. A nested unordered list opts in through \`children.icon\`, \`children.icon_status\`, or the icons on its own items.

## Accessibility

Use ordered lists when order matters. Plain, inline, and icon lists preserve list semantics for assistive technology. Use a descriptive link label when an item contains a link.

The browser exposes the native list and item structure without JavaScript. Keep related entries at the same level and nest lists only to communicate a relationship. Keyboard focus stays on actionable content inside each item.

An icon is decorative by default. If it adds information, give the item an \`icon_label\`. Assistive technology reads this label before the item. Choose shapes that convey the distinction alongside any status color.

### Testing checklist

- Use the keyboard to tab through links or controls in the list and check that focus follows the item order.
- With a screen reader, verify the list type, item count, and nesting, including plain and inline styling.
- Check that labels on meaningful icons are read before their items and decorative icons stay silent.
- At 400% zoom, check marker placement and wrapping for long and nested items.
- Check contrast for item text, markers that convey meaning, and link focus in light and dark variations.

## Content guidelines

Keep items parallel in tone and structure. Use nested lists when child items depend on their parent.

Choose one recognizable icon for a shared idea. Use different shapes when items have different meanings, such as check for included and close for unavailable.

## Integration

Pass slot variables by name when including this component (\`list__content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots.

### Drupal

In a Drupal template, pass the CMS attributes as \`list__attributes: attributes.toArray()\` and isolate the component's context.

Include \`'emulsify-ui-kit:list'\` with an isolated context. Pass \`list__items\` or use the \`list__content\` slot with list items. Use \`@components/list/_list-item.twig\` for composed items.

To give an item markup, pass a rendered field as its \`content\` key.

\`\`\`twig
{{ include('emulsify-ui-kit:list', {
  list__attributes: attributes.toArray(),
  list__icon: 'check',
  list__icon_status: 'success',
  list__items: [{ content: content.field_amenity }],
}, with_context: false) }}
\`\`\`

For icon lists, pass installed Icon filenames without the extension. Translate each meaningful \`icon_label\` in preprocess or the integrating template.

### WordPress

Pass a plain list or render the items separately into the content slot. For an item with HTML, sanitize its content with \`wp_kses_post()\` in PHP and pass the result as \`item_html\` before capturing it in Twig.

\`\`\`twig
{% set amenity %}{{ item_html|raw }}{% endset %}
{{ include('emulsify-ui-kit:list', {
  list__icon: 'check',
  list__icon_status: 'success',
  list__items: [{ content: amenity }],
}, with_context: false) }}
\`\`\`

Map items in PHP. Supply a translated \`icon_label\` on an item if the icon conveys something its content leaves unstated.

## Theming

Default lists use the body color role and shared spacing scale. Set \`list__blockname\` to nest a marker-free list within a parent block. Set \`list__base_class\` to rename the list and its nested items and style them in your theme.
Without the skin, structure preserves native numbering, marker and icon placement, nesting, and inline wrapping.

${componentStyling('list')}

## Changes from 1.x

Use the singular List directory. Rename \`list__addition_classes\` to \`list__additional_classes\`. Marker styling is scoped to the component, and ordered lists display markers by default.
`,
  },
};
