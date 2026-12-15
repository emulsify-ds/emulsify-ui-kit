/**
 * @file Documents Summary Box in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Summary Box highlights key points or next steps within the main flow of a page.

### When to use

- Give readers a short set of takeaways from a longer page.
- Collect related next steps or links under a descriptive heading.

### When not to use

- Use Aside for supporting facts, such as opening hours or contact options, that complement the main content.
- Use Callout to give one or two prominent actions their own section.

### Choose between Summary Box, Aside and Callout

| Need | Component |
| --- | --- |
| Highlight key points or next steps in a named region within the main content. | Summary Box |
| Group supporting facts as labelled values beside the main content. | [Aside](./?path=/docs/components-aside--docs) |
| Give readers one or two prominent actions in their own section. | [Callout](./?path=/docs/components-callout--docs) |

## Anatomy & composition

Supply the required \`summary_box__heading\` and choose a \`summary_box__heading_level\` that follows the page outline. The default heading level is 2. Pass trusted rich text, formatted like Text, through \`summary_box__content\`. Pass rendered components through \`summary_box__body_content\` to keep their own formatting. The rich-text prop and the slot can appear together.

| Markup input | Handling |
| --- | --- |
| \`summary_box__content\` | Rich text, formatted like Text. Pass a render array or sanitized markup marked safe; plain strings are escaped. |

## Variants

The same surface holds key points, related links, and next steps. The Key Points and Next Steps story examples show those content choices.

## Accessibility

The box is a named region in the main content. Its visible heading supplies the name. Supply a page-unique \`summary_box__id\` for a fragment link to the box and a direct reference to its heading. Use distinct headings if the page has several summary boxes. Links and any controls in the rendered slot follow document order.

### Testing checklist

- With a screen reader, check that the box appears as a region with the visible heading as its name.
- Use the keyboard to check the visible focus and reading order of links and any embedded controls.
- At 400% zoom, check that short lists and long links wrap without horizontal scrolling.
- Check text, links, and focus against the layer surface in light, dark, and forced colors.

## Content guidelines

Use a heading that identifies what is being summarized. Keep points short and lead with the information readers are most likely to need. Label links with their destinations or actions.

## Integration

Use the installed theme's SDC prefix and isolate the component context. Give Summary Box its position and width from the surrounding layout.

### Drupal

Pass the rendered summary field to \`summary_box__content\` so Drupal applies the field formatter and text format. Pass the Paragraphs render array to \`summary_box__body_content\` so each paragraph keeps its own styling and attachments. In an SDC render array, put the Paragraphs render array in \`#slots['summary_box__body_content']\`. [Paragraphs](https://www.drupal.org/docs/contributed-modules/paragraphs)

\`\`\`twig
{{ include('emulsify-ui-kit:summary-box', {
  summary_box__heading: 'Before you apply'|t,
  summary_box__content: content.field_summary,
  summary_box__body_content: content.field_summary_blocks,
  summary_box__attributes: attributes.toArray(),
}, with_context: false) }}
\`\`\`

### WordPress

Map a text field and an ACF WYSIWYG field to the component in PHP. For a block pattern, put the rendered output of composed blocks into \`summary_box__body_content\` so the blocks keep their own styles. [ACF get_field](https://www.advancedcustomfields.com/resources/get_field/) · [WordPress HTML filtering](https://developer.wordpress.org/reference/functions/wp_kses_post/)

\`\`\`php
$context['summary_title'] = (string) get_field('summary_title');
$context['summary_html'] = wp_kses_post((string) get_field('summary_body'));
\`\`\`

\`\`\`twig
{% set summary_body %}{{ summary_html|raw }}{% endset %}
{{ include('emulsify-ui-kit:summary-box', {
  summary_box__heading: summary_title,
  summary_box__content: summary_body,
}, with_context: false) }}
\`\`\`

## Theming

Summary Box inherits the surrounding colorway and uses its raised layer role. Set \`--summary-box-border-color\` to change the straight inline-start accent. Classic uses the link role by default. Air uses a fine border and rounds the two opposite corners.

Use \`--summary-box-gap\` to adjust the space between the heading, prose, and optional body.

Structure preserves the reading order, text wrapping, and scroll boundaries for wide content.

${componentStyling('summary-box')}

## Changes from 1.x

New in 2.0.
`,
  },
};
