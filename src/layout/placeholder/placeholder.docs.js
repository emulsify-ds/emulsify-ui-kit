/**
 * @file Documents Placeholder in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Placeholder labels a sample region in a layout preview.

### When to use

- Show where unfinished content will sit when reviewing a page layout.
- Label sample regions in a prototype so reviewers can recognize what each region will contain.

### When not to use

- Use actual content in a published page, such as Text for a finished introduction.
- Use Status to communicate that a request is still running or a task has completed.

## Anatomy & composition

A neutral wrapper provides the border and spacing. A text element labels the area.
Use Placeholder inside Container or Grid to show how available space is allocated.

## Variants

Set \`placeholder__text\` to identify the region. Add BEM modifiers or classes when
the surrounding example needs a distinct presentation.

## Accessibility

The visible label describes the area even when styling is unavailable.
Use the surrounding template to provide any headings and landmarks.

The placeholder renders static text without JavaScript and adds no tab stop. Give the label a short name that identifies its purpose during layout review. Replace the sample with real content before publishing.

### Testing checklist

- Use the keyboard to tab through the surrounding layout and confirm that focus passes over the placeholder.
- With a screen reader, verify that the label is readable where the placeholder appears.
- At 400% zoom, check that the label wraps and the surrounding layout reflows.
- Check the label’s contrast against the area fill in light and dark variations.

## Content guidelines

Keep labels short and name what the finished layout would contain, such as
"Main content" or "Related links". Use actual content for published pages.

## Integration

### Drupal

In a Drupal template, pass the CMS attributes as \`placeholder__attributes: attributes.toArray()\` and isolate the component's context.

\`\`\`twig
{% include '@layout/placeholder/placeholder.twig' with {
  placeholder__text: 'Main content'|t,
} only %}
\`\`\`

### WordPress

Include the layout primitive by path and translate the placeholder copy in the theme.

\`\`\`twig
{{ include('@layout/placeholder/placeholder.twig', {
  placeholder__text: __('Main content', 'textdomain'),
}, with_context: false) }}
\`\`\`

## Theming

Placeholder uses the active colorway's body color for its label and dashed border.
Structure keeps the label readable and wraps it within the available space.

${componentStyling('placeholder', 'layouts')}

## Changes from 1.x

Pass \`placeholder__text\` and \`placeholder__modifiers\` in place of
\`place_holder\` and \`place_holder__modifiers\`. Select \`.placeholder\` and
\`.placeholder__content\` in custom styles.
`,
  },
};
