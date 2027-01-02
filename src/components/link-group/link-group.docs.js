/**
 * @file Documents Link Group in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Use Link Group to present a short list of related destinations.

Use Teaser when one destination needs a linked heading and a short preview with optional media or metadata.
Use Media Box when a heading and introduction should sit above an image, video, or composed media.
Use Main Navigation when the primary navigation landmark needs nested links and a compact menu when the links run out of space.
Use Social Navigation when the navigation landmark lists social profiles with text labels and decorative icons.

### When to use

- Group a few destinations for one task, such as applying, checking eligibility, and finding help.
- Offer a flat list of shortcuts as compact buttons or full-width links.

### When not to use

- Use [Teaser](./?path=/docs/components-teaser--docs) when a link needs a preview, a publication date or other details.
- Use Main Navigation for a site's primary links with submenus.

## Anatomy & composition

A labelled Link Group supplies its CTA list items to Base Navigation.

An optional heading and introduction precede an unordered list of CTA links. Supply the list data or replace the generated list items with a slot.

Rendered heading, introduction, and list item markup in \`link_group__heading\`, \`link_group__text\`, and \`link_group__items_content\` keep their own formatting.

| Markup input | Handling |
| --- | --- |
| \`link_group__heading\`, \`link_group__text\` | Markup, not formatted. Pass a render array or sanitized markup marked safe; plain strings are escaped. |

## Variants

The button display wraps compact CTAs. The boxes display uses a full-width link per box and adds a second column when the container is wide enough.

## Accessibility

Both displays use native links in list order. Set \`link_group__nav_label\` to give an important group a distinct navigation landmark. Icons are decorative. Include any essential information in the visible link labels.

All destinations remain available without JavaScript. Use each link for navigation and choose a label that identifies its purpose out of context. Supply a distinct landmark name when multiple navigation regions appear on one page.

### Testing checklist

- Use the keyboard to tab through both displays in source order and follow each link with Enter.
- With a screen reader, check the list structure, optional landmark name, and link labels.
- At 400% zoom, verify long link labels wrap and targets remain reachable.
- Check contrast for link text, button styling, and focus indicators in light and dark variations.

## Content guidelines

Use short labels that describe where each link goes. Group links that help readers accomplish a shared task.

## Integration

Pass slot variables by name when including this component (\`link_group__items_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots.

### Drupal

In a Drupal template, pass the CMS attributes as \`link_group__attributes: attributes.toArray()\` and isolate the component's context.

Pass \`link_group__items\` as an array with a \`label\` and \`url\` per item. The button display accepts an optional \`icon\` and \`icon_label\`. Pass the rendered introduction field in \`link_group__text\` and use safe processed phrasing content for any HTML in \`link_group__heading\`. For composed content, pass complete list items in the \`link_group__items_content\` slot.

\`\`\`twig
{{ include('emulsify-ui-kit:link-group', {
  link_group__attributes: attributes.toArray(),
  link_group__text: content.field_link_group_intro,
  link_group__items: [{ label: 'View event details'|t, url: event_url }],
}, with_context: false) }}
\`\`\`

### WordPress

Map a link field or menu selection to label and URL pairs. The slot accepts composed list items. Sanitize the introduction in PHP with \`$context['intro_html'] = wp_kses_post((string) $intro);\`, then capture it in Twig. Use the same capture for sanitized phrasing content in the heading.

\`\`\`twig
{% set link_group_intro %}{{ intro_html|raw }}{% endset %}
{{ include('emulsify-ui-kit:link-group', {
  link_group__text: link_group_intro,
  link_group__items: [{ label: __('View event details', 'textdomain'), url: post.link }],
}, with_context: false) }}
\`\`\`

## Theming

The container forwards width, alignment, spacing, anchor, and colorway. A button group with its background enabled uses the shared contained style. Boxes use the current raised surface role. Set \`--link-group-box-background\` on the list wrapper to override that fill and check the resulting contrast. The \`--link-group-border-radius\` hook rounds only the two corners opposite the inline-start accent on each box.

Structure keeps the wrapping button layout, responsive box grid, and CTA targets and focus indicators. Both layouts use CTA’s spacing between each icon and its label.

${componentStyling('link-group')}

## Changes from 1.x

Rename the \`link_group__items\` slot to \`link_group__items_content\`. The \`link_group__items\` prop keeps the same item keys and becomes optional for slot-only groups. Migrate custom styles from the legacy button and link components to CTA classes.
`,
  },
};
