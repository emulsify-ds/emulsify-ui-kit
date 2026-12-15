/**
 * @file Documents Heading in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Heading provides a semantic section title with an optional link.

### When to use

- Name a section at the level that fits the page outline.
- Give a section heading greater visual emphasis while keeping its semantic level.
- Link a heading to its destination when the heading doubles as the link label.

### When not to use

- Use Page Title for the page's main heading with supporting copy or breadcrumbs.
- Use Text for headings that belong inside a formatted field with paragraphs and lists.

## Anatomy & composition

Pass \`heading__content\` for the title and \`heading__url\` for its destination. Composed components can use \`heading__blockname\` to give the heading their own BEM class.

Rendered phrasing content in \`heading__content\` keeps its own formatting within the heading’s type style.

| Markup input | Handling |
| --- | --- |
| \`heading__content\` | Markup, not formatted. Pass a render array or sanitized markup marked safe; plain strings are escaped. |

## Variants

Choose the HTML level with \`heading__level\`. The first \`h1\`–\`h6\` or \`display\` entry in \`heading__modifiers\` controls its appearance. The heading uses its semantic level's style by default.

## Accessibility

Set the level from the page structure. Use descriptive link text when the title navigates somewhere. The plain link inherits Base link and focus styles.

The selected HTML level conveys the heading hierarchy with or without JavaScript. A plain heading adds no keyboard stop. Apply visual sizing separately from the heading level so readers can navigate the page outline.

### Testing checklist

- Use the keyboard to tab to any linked heading and activate it with Enter. Verify plain headings stay outside the tab order.
- With a screen reader, use heading navigation to verify the level and the linked title’s name.
- At 400% zoom, check long titles wrap and remain readable.
- Check contrast for heading text and any link focus indicators in light and dark variations.

## Content guidelines

Use a concise, descriptive title. Use rendered phrasing content for emphasis inside the heading.

## Integration

### Drupal

Use a single-value field with a text format limited to phrasing content. Pass the rendered item into the heading element. A link can receive additional anchor attributes through \`heading__link_attributes\`.

\`\`\`twig
{% if content.field_heading.0 is defined %}
  {{ include('emulsify-ui-kit:heading', {
    heading__attributes: attributes.toArray(),
    heading__content: content.field_heading.0,
    heading__level: 2,
  }, with_context: false) }}
{% endif %}
\`\`\`

### WordPress

Use the content title and the heading level appropriate for the template. To link it, pass a URL string and optional anchor attribute map separately. For a heading that contains markup, use \`wp_kses_post()\` in PHP, restrict the heading to phrasing content, and pass the result to Twig as \`heading_html\`.

\`\`\`twig
{% set heading_content %}{{ heading_html|raw }}{% endset %}
{{ include('emulsify-ui-kit:heading', {
  heading__content: heading_content|default(post.title),
  heading__level: 2,
  heading__url: post.link,
}, with_context: false) }}
\`\`\`

## Theming

Heading and link colors follow the local colorway. Set \`--heading-color\` on a heading or its wrapper to customize its text color. In Air, Display scales down to the H1 size in narrow containers. The heading level still determines the document outline.

Structure keeps the heading and optional link readable when long words wrap.

${componentStyling('heading')}

## Changes from 1.x

The template moved to \`heading/heading.twig\`. Rename \`heading\` and \`heading_url\` to \`heading__content\` and \`heading__url\`. The heading renders its own plain anchor and sets its visual style independently.
`,
  },
};
