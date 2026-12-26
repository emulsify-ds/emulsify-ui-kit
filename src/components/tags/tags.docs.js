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

Choose an appearance with \`tags__appearance\`.

- **Soft** (default) puts bold text on a quiet tint.
- **Outline** draws a thin border and leaves the background clear.
- **Plain** places a small dot before each label.

Set an item's \`icon\` to an Icon name such as \`tag\` to add a decorative 14px symbol. Use \`color\` to tint a soft label or a plain dot. Choose \`primary\`, \`dark\`, \`yellow\`, \`green\`, or \`highlight\`. A CSS color also works when the Tags behavior is attached.

In **Tags Context**, choose **Beside a CTA** to compare a topic with an action. **Inside a Teaser** shows static labels so the summary stays free of interactive content.

Set \`tags__style: 'removable'\` for applied filters. The title remains text. Only the × links to the collection with that filter removed. Supply each removal URL through \`tags__items\`. Items without a valid destination are omitted.

Use \`status\` for \`neutral\`, \`info\`, \`success\`, \`warning\`, or \`error\`. Status takes precedence over \`color\`. The four non-neutral states supply a shared symbol in place of the optional icon. Always name the state in the label.

## Accessibility

Tags preserve list semantics with markers hidden. Linked and static tags have no underline. In Air and Classic, hover and keyboard focus deepen the fill and a press adds a flat wash. Focus also draws a ring. Static labels stay outside the tab order.

Links use their native keyboard behavior. Give each status tag a title that describes the state, such as “Payment overdue.” Its icon and tint support that label. The list, status icons, and valid links render without JavaScript. Check custom colors wherever they are configured.

The × has its own target of at least 24 × 24 CSS pixels. Its accessible name combines the translated \`tags__remove_label\` prefix with the filter name, for example “Remove filter: Health.” The symbol is decorative.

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

The component inherits the colorway’s body ink. In both skins, the bold caption and 8px inline padding fit a single line in 24px. Long labels wrap. Use \`--tags-foreground\` and \`--tags-background\` for local adjustments. The \`--tags-border-color\` hook applies to Outline. Check contrast again after overriding any color.

Set \`--tags-accent\` to adjust the tint before it is mixed with the background. An individual custom color supplied in the tag data takes precedence. Without the skin, the list still wraps, retains its status and remove icons, and keeps removable links keyboard-focusable with a 24px minimum target.

${componentStyling('tags')}

## Changes from 1.x

Rename \`items\` to \`tags__items\`, the \`tags__items\` block to \`tags__items_content\`, and \`tags__addition_classes\` to \`tags__additional_classes\`. Use \`tags__base_class\` to replace the BEM block. Integrations using the earlier 2.0 markup should target \`.tags__remove\` for the removal link and choose Outline to retain the border.
`,
  },
};
