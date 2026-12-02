/**
 * @file Documents Pull Quote in Storybook.
 */

export default {
  description: {
    component: `
## Overview

Pull Quote presents quoted material with an optional attribution.

## Anatomy & composition

The figure contains a native blockquote and an optional caption. Set \`pull_quote__quote\` for the quotation and use the attribution props for its source. Slots accept rendered quotation and attribution content.

## Variants

Set \`pull_quote__style\` to \`bar-left\`, \`bar-right\`, or \`quote-left\` to choose its accent.

## Accessibility

Use this component for actual quotations. Keep the attribution distinct from the quoted text. The decorative quotation mark is hidden from assistive technology.

The native quotation and caption remain available without JavaScript. A plain quote adds no tab stop. If the quote or attribution includes a link, give it a descriptive label and keep it in reading order.

### Testing checklist

- Use the keyboard to tab past a plain quotation and through any links inside a linked quotation.
- With a screen reader, check that the quotation and attribution are understandable in reading order.
- At 400% zoom, verify long quotations and attribution text wrap without overlap.
- Check contrast for quote and attribution text, plus any link focus indicators, in light and dark themes.

## Content guidelines

Preserve the wording of the original quotation. Name the speaker or source when known.

## Integration

Pass slot variables by name when including this component (\`pull_quote__quote_content\`, \`pull_quote__attribution_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots.

### Drupal

In a Drupal template, pass the CMS attributes as \`pull_quote__attributes: attributes.toArray()\` and isolate the component's context.

Include \`'emulsify-ui-kit:pull-quote'\`. Pass rendered rich text as \`pull_quote__quote\` or populate \`pull_quote__quote_content\`.

### WordPress

Map the quotation and attribution from custom fields. Use the quote slot for composed markup.

\`\`\`twig
{{ include('emulsify-ui-kit:pull-quote', {
  pull_quote__quote: quote,
  pull_quote__attribution: speaker,
}, with_context: false) }}
\`\`\`

## Theming

Text and the accent inherit local color roles. Set \`--pull-quote-text-color\` or \`--pull-quote-accent-color\` on the figure or its wrapper to customize them.

## Changes from 1.x

The typography quotation template and the former standalone quotation component are now one component. Use \`pull_quote__quote\` for the content prop and \`pull_quote__quote_content\` for the slot. The attribution renders in a figure caption.
`,
  },
};
