/**
 * @file Documents Accordion in Storybook.
 */

export default {
  description: {
    component: `
## Overview

Use Accordion for related content that readers can expand independently.

Use Tabs when a tablist should select one panel at a time within the same content region.
Use Offcanvas when a button should open a named dialog as a pane or modal.

## Anatomy & composition

Each item is a heading followed by its panel. After Drupal attaches the behavior, the heading contains a CTA button that controls the panel through \`aria-expanded\` and \`aria-controls\`.

## Variants

Set \`accordion__show_controls: true\` to offer Expand all and Collapse all buttons.

## Accessibility

Enter and Space toggle the focused disclosure. Tab and Shift+Tab follow the document order. Collapsed panels use the native \`hidden\` attribute. Server markup exposes the headings and panels while the buttons are hidden. A matching URL fragment opens its item and any containing accordion items. [WAI-ARIA Accordion pattern](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/)

Each disclosure button uses \`aria-expanded\` and references its panel through \`aria-controls\`. Supply unique panel IDs and use a concise heading that describes the content. The URL fragment enhancement requires JavaScript.

### Testing checklist

- Use the keyboard to tab through the controls, then open and close panels with Enter and Space. Check the optional expand-all and collapse-all actions.
- With a screen reader, verify each button’s label, expanded state, and associated content.
- At 400% zoom, verify long headings wrap and expanded content stays readable.
- Check contrast for text, toggle icons, and visible focus against their backgrounds in light and dark themes.
- Disable JavaScript and verify every panel is still readable. Re-enable it and open a deep link to a nested panel.

## Content guidelines

Write headings that help readers predict the panel contents. Set the item heading level to fit the surrounding document outline.

## Integration

Pass slot variables by name when including this component (\`accordion__items_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots.

### Drupal

In a Drupal template, pass the CMS attributes as \`accordion__attributes: attributes.toArray()\` and isolate the component's context.

Pass a unique \`accordion__id\` for each instance. Pass \`id\`, \`heading\`, and \`content\` for each item. Use identifiers with letters and digits separated by single hyphens or underscores. Link to an item using \`#accordion-{accordion__id}--{item.id}\`. To compose disclosures in a slot, use \`accordion__items_content\` and include \`@components/accordion/_accordion-item.twig\` with the accordion ID and a distinct item ID.

\`\`\`twig
{{ include('emulsify-ui-kit:accordion', {
  accordion__attributes: attributes.toArray(),
  accordion__id: 'event-faq',
  accordion__items: faq_items,
  accordion__expand_all_label: 'Expand all'|t,
  accordion__collapse_all_label: 'Collapse all'|t,
}, with_context: false) }}
\`\`\`

### WordPress

Map editor fields to a list of stable IDs, headings, and rendered panel content. [Load component behaviors in WordPress](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal)

\`\`\`twig
{{ include('emulsify-ui-kit:accordion', {
  accordion__id: 'event-faq',
  accordion__items: faq_items,
  accordion__expand_all_label: __('Expand all', 'textdomain'),
  accordion__collapse_all_label: __('Collapse all', 'textdomain'),
}, with_context: false) }}
\`\`\`

## Theming

Set the shared container width, spacing, and theme props. The buttons and dividers inherit the active theme's color roles.

## Changes from 1.x

Use \`heading\` and \`content\` in each item in place of \`accordion__item__heading\` and \`accordion__item__content\`. Rename the \`accordion__items\` slot to \`accordion__items_content\`. If you override the item partial's body block, use \`accordion__item__body_content\`. Set \`accordion__show_controls\` explicitly for bulk controls. Item links use stable, caller-supplied IDs.
`,
  },
};
