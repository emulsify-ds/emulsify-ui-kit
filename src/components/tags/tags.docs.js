/**
 * @file Documents Tags in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Tags label related topics or show a short state. A tag can also link to a page or filtered list for its topic.

### When to use

- Show the topics assigned to an article or event.
- Link a topic label to a page that lists related content.
- Show the state of an item, such as “Approved” or “Needs review.”
- Let readers remove an applied filter from a collection.

### When not to use

- Use Form Input when people need to enter or select their own tags.
- Use Status for feedback after a task, such as a confirmation that an update was saved.
- Use CTA for a next step that needs a prominent button or link.

## Anatomy & composition

The component renders an unordered list. Each item contains a text label or a link. In the default style, use the \`tags__items_content\` slot to supply composed list items.

List items supplied through \`tags__items_content\` keep their own formatting.

## Variants

Tags have an outline by default. Set an item's \`color\` to \`primary\`, \`dark\`, \`yellow\`, \`green\`, or \`highlight\` for a tint from the active colorway. Highlight pairs a tint of the theme's highlight role with its highlight text role. A CSS color also works as a custom tint when the Drupal behavior is attached.

Set \`tags__style: 'removable'\` to turn linked items into removal links with an × icon. For each item, supply the URL for the collection after removing that filter. Only items with valid destinations render in this style. Pass them as \`tags__items\`.

Set an item’s \`status\` to \`neutral\`, \`info\`, \`success\`, \`warning\`, or \`error\`. Status takes precedence over \`color\`. A non-neutral status adds a decorative icon before the title and a matching tint. Neutral keeps the title without a tint or icon. Use the Statuses story control to preview all five.

## Accessibility

Tags preserve list semantics with markers hidden. Links have a visible underline and focus indicator. Static labels stay outside the tab order. Labels use colorway foreground colors, including when an accent is present.

Links use their native keyboard behavior. Give each status tag a title that describes the state, such as “Payment overdue.” Its icon and tint support that label. The list, status icons, and valid links render without JavaScript. Check custom colors wherever they are configured.

Removal links include the visually hidden \`tags__remove_label\` before each visible title. The English default produces names such as “Remove filter: Health.” Translate the prefix in the integration. The × icon is decorative.

### Testing checklist

- Use the keyboard to tab through linked tags and activate them with Enter. Check that static tags add no extra stops.
- With a screen reader, confirm the list structure and the meaning of each link label.
- Activate a removal link and check that it removes the named filter and preserves the others.
- At 400% zoom, verify the tags wrap and their labels and focus rings remain visible.
- Check contrast for default and custom accents, text, links, and visible focus in light and dark variations.

## Content guidelines

Use short, specific topic names. Make the label describe the destination when the tag links somewhere.

## Integration

Pass the \`tags__items_content\` slot by name when including the default style. Drupal themes with \`enforce_prop_schemas: true\` can use this slot. The removable style takes the \`tags__items\` prop.

### Drupal

In a Drupal template, pass the CMS attributes as \`tags__attributes: attributes.toArray()\` and isolate the component's context.

Include \`'emulsify-ui-kit:tags'\` with an isolated context and pass \`tags__items\`. Set \`title\` for each item and include \`url\` for linked topics. Load the component's behavior and Drupal once for custom tints.

\`\`\`twig
{{ include('emulsify-ui-kit:tags', {
  tags__attributes: attributes.toArray(),
  tags__items: term_links,
}, with_context: false) }}
\`\`\`

### WordPress

Map term names and links to title and URL pairs. Pass a rendered custom list through the items slot. [Load component behaviors in WordPress](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal)

\`\`\`twig
{{ include('emulsify-ui-kit:tags', {
  tags__items: term_links,
}, with_context: false) }}
\`\`\`

## Theming

The component inherits the colorway and uses its body, background, and focus roles. A status icon uses the same foreground ink as its text. For local adjustments, scope \`--tags-foreground\`, \`--tags-background\`, or \`--tags-border-color\`. Verify contrast when overriding these values.

Set \`--tags-accent\` to adjust the tint before it is mixed with the background. An individual custom color supplied in the tag data takes precedence. Without the skin, the list still wraps, retains its status and remove icons, and keeps removable links keyboard-focusable with a 24px minimum target.

${componentStyling('tags')}

## Changes from 1.x

Rename \`items\` to \`tags__items\`, the \`tags__items\` block to \`tags__items_content\`, and \`tags__addition_classes\` to \`tags__additional_classes\`. Use \`tags__blockname\` or \`tags__additional_classes\` in place of \`tags__base_class\`. Color values tint the background while the colorway controls the text color.
`,
  },
};
