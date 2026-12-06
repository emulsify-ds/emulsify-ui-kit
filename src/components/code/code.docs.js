/**
 * @file Documents Code in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Code displays a literal snippet and preserves line breaks and indentation.

### When to use

- Show a command that someone can copy, including its arguments and flags.
- Show a configuration example where newlines and indentation matter.

### When not to use

- Use Text for a sentence with a short inline command or filename.
- Use Table for a reference that compares commands and their options in rows and columns.

## Anatomy & composition

The panel contains a native preformatted element and a code element. Pass
literal source to \`code__content\` or fill \`code__snippet_content\` with
author-controlled syntax highlighting markup.

## Variants

The panel uses the surrounding light or dark theme. Long lines scroll inside
the panel.

## Accessibility

Tab to the labelled code region to scroll long lines with the keyboard.
Provide a distinct \`aria-label\` in \`code__attributes\` when several panels
appear together. Use text alongside an example when readers need an explanation.

The labelled code region provides a keyboard target even without JavaScript. Preserve significant spaces and line breaks. A long code sample may need its own horizontal scrollbar. Keep surrounding prose and the page itself within the viewport.

### Testing checklist

- Tab to the code region, scroll with the keyboard, and confirm that Tab can leave it.
- With a screen reader, identify the code region by its label and check the reading order of the sample and explanation.
- At 400% zoom, confirm any horizontal scrolling stays inside the code region.
- Check contrast for code text and the region’s visible focus indicator in light and dark themes.

## Content guidelines

Use short, readable examples. Include significant spaces and line breaks in
the source text.

## Integration

Pass slot variables by name when including this component (\`code__snippet_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots.

### Drupal

In a Drupal template, pass the CMS attributes as \`code__attributes: attributes.toArray()\` and isolate the component's context.

Include \`'emulsify-ui-kit:code'\` with an isolated context and pass
\`code__content\`. The component escapes literal code, including HTML tags.

\`\`\`twig
{{ include('emulsify-ui-kit:code', {
  code__attributes: attributes.toArray(),
  code__content: snippet,
  code__label: 'Code sample'|t,
}, with_context: false) }}
\`\`\`

### WordPress

Pass the source as plain text. The component escapes it for display.

\`\`\`twig
{{ include('emulsify-ui-kit:code', {
  code__content: snippet,
  code__label: __('Code sample', 'textdomain'),
}, with_context: false) }}
\`\`\`

## Theming

The foreground and border use the surrounding color roles. The panel paints the current raised surface role.
Pass an additional class when a particular panel needs local styling.

${componentStyling('code')}

## Changes from 1.x

Include \`'emulsify-ui-kit:code'\`. Rename the \`code_content\` prop to
\`code__content\` and the block to \`code__snippet_content\`.
`,
  },
};
