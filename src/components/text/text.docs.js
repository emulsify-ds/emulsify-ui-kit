/**
 * @file Documents Text in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Text presents a complete formatted field inside a section container.

### When to use

- Render a complete editorial field that includes paragraphs, headings, or lists.
- Give formatted copy its own section width and theme.
- Place a quotation in the flow of an article when readers need the surrounding context.

### When not to use

- Use Heading for a standalone section title at a chosen level.
- Use Text with Media for a section that arranges copy beside an image or video.
- Use Code when a literal snippet needs to preserve indentation and line breaks.

## Anatomy & composition

Pass processed prose through \`text__content\` or \`text__formatted_content\`. The wrapper formats everything in the prop or slot, including headings, paragraphs, lists, and quotations. Place components in an unformatted content area so they keep their own styles.

## Variants

The whole-field component accepts shared container width, theme, alignment, and spacing. Use \`@components/text/_text.twig\` to render one paragraph, division, or span inside a composed component.

## Accessibility

Use heading levels that follow the page outline. Use real lists and descriptive anchor text. Preserve the emphasis and structure of the document when preparing the field.

Submitted text renders as HTML without JavaScript. Use native links and controls in document order. Ensure author-supplied tables, images, and other embedded content have their own accessible labels and alternatives.

### Testing checklist

- Use the keyboard to tab through links and any controls in the supplied content and operate them using the appropriate keys.
- With a screen reader, check headings, lists, and whether link names make sense out of context.
- At 400% zoom, verify that long words, links, and authored content wrap or scroll within their own regions.
- Check contrast for authored text, links, and focus indicators in light and dark themes.

## Content guidelines

Break longer content into short sections with descriptive headings. Use a divider between related groups where the transition is meaningful.

## Integration

Pass slot variables by name when including this component (\`text__formatted_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots. When placing Text inside another component, use \`text__spacing: 'none'\` and \`text__width: 'full'\` to use the surrounding content area’s spacing and width.

### Drupal

In a Drupal template, pass the CMS attributes as \`text__attributes: attributes.toArray()\` and isolate the component's context.

Pass a rendered text field or a value Drupal has processed through a text format. For a single composed element, pass \`text__element\` and the element's content to the partial with an isolated Twig context.

### WordPress

Use the formatted content slot for processed post content. Mark the content safe in the integrating template once the site has rendered and sanitized it.

\`\`\`twig
{% set formatted_body %}{{ post.content|raw }}{% endset %}
{{ include('emulsify-ui-kit:text', {
  text__formatted_content: formatted_body,
}, with_context: false) }}
\`\`\`

## Theming

The wrapper uses theme roles for body text and headings. The Base stylesheet supplies plain link styles. Set \`--formatted-text-color\` to customize the wrapper's body text color.

${componentStyling('text')}

## Changes from 1.x

The whole-field template stays at \`text/text.twig\` and uses \`text__formatted_content\` for its slot. Replace the previous typography element and paragraph templates with \`text/_text.twig\`. The partial defaults to a paragraph, so set \`text__element: div\` for block-level markup.
`,
  },
};
