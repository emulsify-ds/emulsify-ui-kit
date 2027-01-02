/**
 * @file Documents Page Title in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Page Title introduces a page with its primary heading and optional supporting content.

Use Hero when the introduction needs a display heading with a configurable level and a tall layout option.
Use Banner when a section introduction needs independent copy alignment and a slot for a caption below its media.

### When to use

- Name a page with its main heading, such as the title of a service or resource.
- Place breadcrumbs, a brief description, or an action alongside the page title.

### When not to use

- Use Heading for a subordinate section title within the page.
- Use Hero for a large introduction with a tall layout or a background video.

## Anatomy & composition

The optional breadcrumb trail appears above the heading. Add an overline before the heading and a subheading, rendered description, or up to two CTA links after it. A media slot accepts a composed image or video.

The optional breadcrumbs, description, and media slots keep the formatting of their rendered content. For prose in the description, supply a rendered text field or Text component.

## Variants

Inline media sits beside the copy when the component has enough space. Set the media alignment to left or right. Stacked media always sits below the copy. Both layouts keep the copy before the media in the document order.

Set \`page_title__gradient\` to \`option-1\`, \`option-2\` or \`option-3\` to place the title and optional media on a gradient in the dark variation. The default \`none\` respects \`page_title__show_background\`. [Compare the gradients](./?path=/story/layout-container--gradients).

## Accessibility

Page Title renders one h1. Use it once inside the main landmark and place the rest of the page under h2 headings. Keep breadcrumbs in a labelled navigation landmark and give meaningful media a text alternative.

The heading, supporting copy, and links render without JavaScript. Keep navigation separate from the heading text and use descriptive CTA labels. If you supply a custom media slot, provide a meaningful alternative and keyboard access for any interactive media.

### Testing checklist

- Use the keyboard to tab through the breadcrumbs, CTAs, and media controls in the page’s reading order.
- With a screen reader, verify the single main h1 and any breadcrumb landmark, link names, or media alternatives.
- At 400% zoom, check that the title, description, actions, and media fit the available width.
- Check contrast for heading, copy, links, and focus indicators in light and dark variations.

## Content guidelines

Name the page directly. Use the subheading for short supporting text and the description slot for rendered content. Keep actions focused on the main tasks and use distinct link labels.

## Integration

Pass slot variables by name when including this component (\`page_title__breadcrumbs_content\`, \`page_title__description_content\`, \`page_title__media_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots.

### Drupal

In a node template, pass the caller attributes as \`page_title__attributes: attributes.toArray()\` and isolate the component's context.

Pass the node title as plain text and the description as a rendered field. Render the remaining fields once so their cache metadata bubbles. Place the rendered Drupal breadcrumb or Breadcrumbs component in \`page_title__breadcrumbs_content\`. Use \`page_title__media_content\` for a rendered media field and \`page_title__ctas\` for up to two actions with content, url, and optional icon and icon_position fields.

\`\`\`twig
{% set rendered = content|without('field_description')|render %}
{{ include('emulsify-ui-kit:page-title', {
  page_title__attributes: attributes.toArray(),
  page_title__heading: node.label(),
  page_title__breadcrumbs_content: rendered_breadcrumbs,
  page_title__description_content: content.field_description,
}, with_context: false) }}
\`\`\`

### WordPress

Use the queried post title and optional rendered breadcrumb and description slots.

\`\`\`twig
{{ include('emulsify-ui-kit:page-title', {
  page_title__heading: post.title,
  page_title__breadcrumbs_content: rendered_breadcrumbs,
  page_title__description_content: post.excerpt|striptags,
}, with_context: false) }}
\`\`\`

## Theming

Page Title uses the active colorway's body and heading roles. Set the shared Container props for section width, spacing, colorway variation, and background.

Structure keeps the breadcrumb, copy, actions, and media in their responsive layout, including either inline media alignment.

${componentStyling('page-title')}

## Changes from 1.x

Replace the separate link labels, URLs, and icon fields with the CTA array. Move the description and media blocks into their corresponding content slots. Compose Image or Video in the media slot with its own caption or credit props, and set the layout and alignment on Page Title.
`,
  },
};
