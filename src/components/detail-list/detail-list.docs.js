export default {
  description: {
    component: `
## Overview

Detail List groups practical facts for an event, service, or location. Use it for details that people are likely to scan together.

## Anatomy & composition

Each row in the description list pairs a label with one or more values. The label may include a decorative icon. Place optional follow-up content in the \`detail_list__suffix_content\` slot after the list.

## Variants

Rows stack in a narrow container and align labels and values in columns at the medium container breakpoint. Set the width, spacing, and theme through the shared container props.

## Accessibility

Native description list markup keeps each label associated with its values. Icons stay hidden from assistive technology, so the label carries the complete meaning.

### Testing checklist

- Check that each label and its values are read together by a screen reader.
- Tab through linked values and confirm the focus indicator is visible in both themes.
- At 400% zoom, check that long entries wrap in reading order.

## Content guidelines

Keep labels brief and specific. Add repeated values separately so they appear on their own lines. A value can be a string, a number, or an object with \`content\` and an optional \`url\`. Give linked values text that describes their destination.

## Drupal usage

Pass the caller attributes as a plain array through \`detail_list__attributes\`. Supply a page-unique \`detail_list__id\` when the section needs an anchor.

\`\`\`twig
{{ include('@components/detail-list/detail-list.twig', {
  detail_list__attributes: attributes.toArray(),
  detail_list__id: 'workshop-details',
  detail_list__items: [
    { label: 'Cost'|t, values: ['Free'|t] },
  ],
}, with_context: false) }}
\`\`\`

## Theming

Rows inherit the enclosing theme when the theme props are empty. Set \`--detail-list-rule\` on the containing element to override the rule color.

## Changes from 1.x

Detail List is new in 2.0.
`,
  },
};
