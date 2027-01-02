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

The wrapper contains a toolbar and a labelled preformatted region. Pass
literal source to \`code__content\` or fill \`code__snippet_content\` with
author-controlled syntax highlighting markup.

The snippet slot preserves the markup and its formatting inside the preformatted code region.

## Variants

The panel uses the surrounding light or dark variation. Long lines scroll inside the panel. Copy is on by default. Set \`code__show_copy_button: false\` to omit the button.

Set \`code__max_lines\` to an initial height in lines. A longer sample scrolls within that height. The enhanced Show all lines button switches between the capped and full heights.

## Accessibility

Tab to the labelled code region to scroll long lines with the keyboard.
Provide a distinct \`code__label\` when several panels
appear together. Use text alongside an example when readers need an explanation.

The labelled code region provides a keyboard target even without JavaScript. Preserve significant spaces and line breaks. A long code sample may need its own horizontal scrollbar. Keep surrounding prose and the page itself within the viewport.

The Copy button appears when the behavior attaches. Its name joins its visible label with the code region name. A status message reports success or failure while focus stays on the button. The height control exposes its expanded state and keeps the preformatted region available at either height. The capped region remains scrollable without JavaScript.

### Testing checklist

- Tab to the code region, scroll with the keyboard, and confirm that Tab can leave it.
- With a screen reader, identify the code region by its label and check the reading order of the sample and explanation.
- Activate Copy twice and check that each result is announced. Check that a rejected clipboard write reports a failure and keeps focus on the button.
- Expand and collapse a capped example with the keyboard. With JavaScript disabled, scroll the capped region and select its source text.
- At 400% zoom, confirm any horizontal scrolling stays inside the code region.
- Check contrast for code text and the region’s visible focus indicator in light and dark variations.

## Content guidelines

Use short, readable examples. Include significant spaces and line breaks in
the source text.

Name the sample for its purpose, such as “Theme setup command”. Keep syntax-highlighted markup in the snippet slot to text and its presentation. Copy transfers the exact text of the code element, including leading and trailing whitespace.

## Integration

Pass slot variables by name when including this component (\`code__snippet_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots.

### Drupal

In a Drupal template, pass the CMS attributes as \`code__attributes: attributes.toArray()\` and isolate the component's context.

Include \`'emulsify-ui-kit:code'\` with an isolated context and pass
\`code__content\`. The component escapes literal code, including HTML tags.

The SDC attaches its behavior with Drupal and once. Serve over HTTPS or localhost for clipboard writes. Translate any supplied control and feedback labels in the integration.

\`\`\`twig
{{ include('emulsify-ui-kit:code', {
  code__attributes: attributes.toArray(),
  code__content: snippet,
  code__label: 'Code sample'|t,
  code__max_lines: 8,
}, with_context: false) }}
\`\`\`

### WordPress

Pass the source as plain text. The component escapes it for display. Enqueue the built Code script after the behavior shim to enable Copy and Show all lines. [Loading component behaviors](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal)

\`\`\`twig
{{ include('emulsify-ui-kit:code', {
  code__content: snippet,
  code__label: __('Code sample', 'textdomain'),
}, with_context: false) }}
\`\`\`

## Theming

The foreground and border use the surrounding color roles. The panel paints the current raised surface role.
Pass an additional class when a particular panel needs local styling.
Without the skin, structure keeps the keyboard-scrollable sample, height limit, copy feedback, and usable controls.

${componentStyling('code')}

## Changes from 1.x

Include \`'emulsify-ui-kit:code'\`. Rename the \`code_content\` prop to
\`code__content\` and the block to \`code__snippet_content\`.

The Code block class and \`code__attributes\` now belong to the outer wrapper. Update selectors that expected \`pre.code\` to use the \`.code__pre\` element. Pass the preformatted region name through \`code__label\`.
`,
  },
};
