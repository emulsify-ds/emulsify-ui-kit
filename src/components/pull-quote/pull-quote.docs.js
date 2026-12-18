/**
 * @file Documents Pull Quote in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Use Pull Quote to highlight a short excerpt in its own section. Use a native \`<blockquote>\` inside Text for a quotation that belongs in the flow of a longer formatted field.

### When to use

- Highlight a short quote in its own section so readers can find it while scanning.
- Credit a speaker by name and role, with an optional portrait or avatar.

### When not to use

- Use a block quotation within Text when the surrounding paragraphs establish its context.
- Use Callout to draw attention to a next step with a link or button.

## Anatomy & composition

Container supplies width, spacing, and colorway around a figure. The figure holds a native \`<blockquote>\` and, when attribution has content, a caption. The caption presents the speaker's name and subtitle as text. HTML reserves \`<cite>\` for the title of a work. Use the attribution slot when the source calls for a title.

Pass the source URL in \`pull_quote__source_url\`. The component accepts relative, HTTP, and HTTPS URLs and puts an accepted value in the quote's \`cite\` attribute. Browsers do not display that attribute as a source link.

Markup supplied as \`pull_quote__quote\` or in the quote, attribution, and image slots keeps its own formatting.

| Markup input | Handling |
| --- | --- |
| \`pull_quote__quote\` | Markup, not formatted. Pass a render array or sanitized markup marked safe; plain strings are escaped. |

## Variants

Choose Quote Mark for the default decorative opening mark or Bar for an inline-start rule. An optional Avatar sits beside the attribution and needs a caption. A Portrait appears above the quotation in a narrow container and sits beside it from the medium container breakpoint. It can appear without a caption.

The section defaults to content width, one spacing unit, and a transparent background. It inherits the surrounding colorway. Use the width, colorway, variant, and image controls to review these options in Storybook.

Set \`pull_quote__gradient\` to \`option-1\`, \`option-2\` or \`option-3\` to place the quotation and attribution on a gradient in the dark variation. The default \`none\` respects \`pull_quote__show_background\`. [Compare the gradients](./?path=/story/layout-container--gradients).

## Accessibility

The quotation comes before the name and subtitle in reading order. The opening mark is decorative. A portrait or avatar with an empty alternative is decorative when the attribution identifies the speaker. Supply concise alternative text when the image adds information. When passing image markup through the slot, supply the appropriate alternative in that markup.

When the pull quote repeats text that is already on the page, you can set \`aria-hidden: 'true'\` through \`pull_quote__attributes\` if the entire section contains no links or other focusable content. Keep the original passage available to assistive technology.

### Testing checklist

- In both image layouts, check that assistive technology reads the quote and attribution in order and skips the decorative mark and images with empty alternatives.
- Tab through links supplied in the quote or attribution. Verify visible focus and confirm a plain quotation adds no tab stop.
- At 400% zoom, check that long quotes and names wrap and that the portrait fits above the text without horizontal scrolling.
- Check the text and link contrast in light and dark variations.

## Content guidelines

Preserve the exact wording of the excerpt and keep it brief. Credit the speaker or author and use the subtitle for their role or context. Use a portrait with room for a 3:4 crop or an avatar that reads at a small circular size.

When you pass a source set, Pull Quote supplies a default sizes value for the selected image layout. Supply \`pull_quote__image.sizes\` if your theme changes how much space the image takes.

## Integration

Pass the quotation through \`pull_quote__quote\` or supply rendered markup as \`pull_quote__quote_content\`. Use \`pull_quote__attribution_content\` to replace the name and subtitle. The avatar remains beside custom attribution. Pass rendered image markup in \`pull_quote__image_content\` to replace the image generated from props.

### Drupal

Use the installed theme's component ID and pass caller attributes as a plain map. Pass the rendered quotation field to \`pull_quote__quote\`. Pass rendered content or render arrays for composed attribution and media in the slots. These slots work with \`enforce_prop_schemas: true\`.

\`\`\`twig
{{ include('emulsify-ui-kit:pull-quote', {
  pull_quote__attributes: attributes.toArray(),
  pull_quote__quote: content.field_quotation,
  pull_quote__name: speaker_name,
  pull_quote__subtitle: speaker_role,
  pull_quote__source_url: source_url,
  pull_quote__image_content: content.field_portrait,
  pull_quote__image_layout: 'portrait',
}, with_context: false) }}
\`\`\`

### WordPress

With Timber, pass plain attribution values. Sanitize the quote in PHP with \`$context['quote_html'] = wp_kses_post((string) $quote);\` and capture it before including Pull Quote.

\`\`\`twig
{% set quote_body %}{{ quote_html|raw }}{% endset %}
{{ include('emulsify-ui-kit:pull-quote', {
  pull_quote__quote: quote_body,
  pull_quote__name: speaker_name,
  pull_quote__subtitle: speaker_role,
  pull_quote__image: {
    src: speaker_image.src,
    alt: speaker_image.alt,
  },
}, with_context: false) }}
\`\`\`

## Theming

Scope \`--pull-quote-text-color\` and \`--pull-quote-accent-color\` to the figure or a wrapper. They default to \`--clr-heading\` and \`--clr-primary\`. The name uses the body color and the subtitle uses the secondary color. Use the shared Container props to set the section's width, colorway, background, spacing, and anchor. Keep the accent decorative and verify text contrast when overriding color roles.

Structure keeps the quotation, attribution, avatar, and portrait arranged and sized when the skin is removed.

${componentStyling('pull-quote')}

## Changes from 1.x

Both legacy quotation templates have been consolidated into the Pull Quote section. Move the quote and attribution to the \`pull_quote__*\` props or slots and pass caller attributes through \`pull_quote__attributes\` for the outer section. Choose Bar for either legacy bar style or Quote Mark for the legacy opening mark. Use the attribution slot for work titles that should retain \`<cite>\` markup.
`,
  },
};
