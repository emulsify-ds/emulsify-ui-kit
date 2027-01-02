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
- Give formatted copy its own section width and colorway.
- Place a quotation in the flow of an article when readers need the surrounding context.

### When not to use

- Use Heading for a standalone section title at a chosen level.
- Use Text with Media for a section that arranges copy beside an image or video.
- Use Code when a literal snippet needs to preserve indentation and line breaks.

## Anatomy & composition

The wrapper formats headings, paragraphs, lists, and quotations from either input. Place components in an unformatted content area so they keep their own styles.

| Markup input | Handling |
| --- | --- |
| \`text__content\` | Rich text, formatted like Text. Pass a render array or sanitized markup marked safe; plain strings are escaped. |
| \`text__heading\` | Markup, not formatted. Pass a render array or sanitized markup marked safe; plain strings are escaped. |
| \`text__formatted_content\` | Rendered rich text that replaces text__content; formatted like Text. |

## Variants

Air and Classic underline links in a paragraph. Hover or Tab to a link to see the line sweep out and back under each line of text. With reduced motion the underline stays in place. Try **Base → Typography → Link Underlines** for wrapped and right-to-left examples.

The whole-field component accepts shared container width, colorway, alignment, and spacing. Formatted tables use the same cell and caption styles as Table. Editorial figures use the caption type style. Left- and right-aligned figures sit in the flow on narrow containers. Use \`@components/text/_text.twig\` to render one paragraph, division, or span inside a composed component.

## Accessibility

Use heading levels that follow the page outline. Use real lists and descriptive anchor text. Preserve the emphasis and structure of the document when preparing the field.

Submitted text renders as HTML without JavaScript. Use native links and controls in document order. Ensure author-supplied tables, images, and other embedded content have their own accessible labels and alternatives.

Give a wide editorial table a local scroll wrapper with \`tabindex="0"\`, \`role="region"\`, and a name from its caption. This makes the wrapper reachable with the keyboard across browsers. The table retains its native cells and header relationships. [MDN overflow guidance](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/overflow#accessibility)

### Testing checklist

- Use the keyboard to tab through links and any controls in the supplied content and operate them using the appropriate keys.
- With a screen reader, check headings, lists, and whether link names make sense out of context.
- At 400% zoom, verify that long words, links, and authored content wrap or scroll within their own regions.
- Tab to a named wide-table wrapper. Scroll the columns with arrow keys, then Tab out. Check that image and caption stay within the text width at 320 CSS px.
- Check contrast for authored text, links, and focus indicators in light and dark variations.

## Content guidelines

Break longer content into short sections with descriptive headings. Use a divider between related groups where the transition is meaningful.

Use a concise caption and meaningful column and row headers for tabular data. Describe what an image contributes in its alternative text and use its caption for visible context.

## Integration

Pass slot variables by name when including this component (\`text__formatted_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots. When placing Text inside another component, use \`text__spacing: 'none'\` and \`text__width: 'full'\` to use the surrounding content area’s spacing and width.

Text lays out the supplied content on first paint and has no behavior to attach. Air uses Mona Sans. The Classic preview preloads regular and bold Inter so line wrapping settles early. On a production page, preload critical fonts if they would otherwise arrive after the text paints. Include intrinsic dimensions on editorial images to reserve space while they load. [Layout shift guidance](https://web.dev/articles/optimize-cls/)

### Drupal

In a Drupal template, pass the CMS attributes as \`text__attributes: attributes.toArray()\` and isolate the component's context.

Pass a rendered field or text Drupal has processed through a text format to \`text__content\`. In this node template, capture the Body field with the title prefix and suffix and pass it through \`text__formatted_content\` so Drupal's contextual links stay inside the component. For a single composed element, pass \`text__element\` and the element's content to the partial with an isolated Twig context.

\`\`\`twig
{% set formatted_body %}{{ title_prefix }}{{ title_suffix }}{{ content.body }}{% endset %}
{{ include('emulsify-ui-kit:text', {
  text__attributes: attributes.toArray(),
  text__formatted_content: formatted_body,
}, with_context: false) }}
\`\`\`

Drupal’s CKEditor table appears as a figure in the editor and is saved as a native table with a caption. Text styles both forms. Drupal’s caption and alignment filters supply \`caption-img\`, \`align-left\`, \`align-center\`, and \`align-right\` for figures. For a wide saved table, add the focusable wrapper in the rendered field or use the Table component to manage overflow focus automatically. [Drupal’s table conversion test](https://api.drupal.org/api/drupal/core%21modules%21ckeditor5%21tests%21src%21FunctionalJavascript%21TableTest.php/function/TableTest%3A%3AtestTableConversion/11.x)

### WordPress

Use the formatted content slot for processed post content. In PHP, expose the sanitized result as \`$context['body_html'] = wp_kses_post((string) $rendered_post_content);\`, then capture it in the integrating template.

Text styles \`wp-block-table\`, \`wp-block-image\`, and the \`alignleft\`, \`aligncenter\`, and \`alignright\` classes. For tables that overflow, let an authorized block renderer add the scroll region attributes to the figure. Give each caption a document-unique ID.

\`\`\`twig
{% set formatted_body %}{{ body_html|raw }}{% endset %}
{{ include('emulsify-ui-kit:text', {
  text__formatted_content: formatted_body,
}, with_context: false) }}
\`\`\`

An authored table wrapper can use the native table caption for its region name.

\`\`\`html
<div class="table-scroll" tabindex="0" role="region" aria-labelledby="hours-caption">
  <table>
    <caption id="hours-caption">Opening hours by branch</caption>
    <thead><tr><th scope="col">Branch</th><th scope="col">Weekdays</th></tr></thead>
    <tbody><tr><th scope="row">Central</th><td>9 am–6 pm</td></tr></tbody>
  </table>
</div>
\`\`\`

## Theming

The wrapper uses color roles for body text and headings. The Base stylesheet supplies plain link styles. In Air, editorial lists use highlight markers and editorial tables use the same hairlines and header surface as Table. Set \`--formatted-text-color\` to customize the wrapper's body text color.

Structure preserves word wrapping, editor media alignment, and scrolling for wide tables and code blocks.

${componentStyling('text')}

## Changes from 1.x

The whole-field template stays at \`text/text.twig\` and uses \`text__formatted_content\` for its slot. Replace the previous typography element and paragraph templates with \`text/_text.twig\`. The partial defaults to a paragraph, so set \`text__element: div\` for block-level markup.
`,
  },
};
