/**
 * @file Documents Detail List in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Detail List groups practical facts for an event, service, or location. Use it for details that people are likely to scan together.

Use Resource List when each entry links to a resource and can display a date or file details.
Use Aside when supporting facts belong in a labeled complementary landmark with optional actions around a compact description list.
Use Table when readers compare data across rows and columns with headers.
Use Stats Group when a responsive grid should present several related metrics, each with its own label.

### When to use

- Group practical facts people may scan together, such as an event's date, time, and venue.
- Pair labels with their values, such as a location with several opening times.
- Link a value when it leads to supporting information, such as directions to a venue.

### When not to use

- Use Table when readers compare information across columns or rows.
- Use Aside for supporting facts in a complementary landmark with optional actions.
- Use Resource List when the entries are resources readers need to open or download.

## Anatomy & composition

Each row in the description list pairs a label with one or more values. The label may include a decorative icon. Place optional follow-up content in the \`detail_list__suffix_content\` slot after the list.

Composed suffix content keeps its own formatting.

## Variants

Rows stack in a narrow container and align labels and values in columns at the medium container breakpoint. Set the width, spacing, and colorway through the shared container props.

## Accessibility

Native description list markup keeps each label associated with its values. Icons stay hidden from assistive technology, so the label carries the complete meaning.

Linked values are native anchors and follow the description order. Plain labels and values remain readable without JavaScript. Group repeated values under one term and describe each link destination explicitly.

### Testing checklist

- Tab through linked values and follow them with Enter. Verify static terms and values stay outside the tab order.
- With a screen reader, check that each term is associated with all its values and decorative icons are skipped.
- At 400% zoom, verify that long terms and entries wrap in reading order.
- Check contrast for text, links, and keyboard focus against the enclosing background in light and dark variations.

## Content guidelines

Keep labels brief and specific. Add repeated values separately so they appear on their own lines. A value can be a string, a number, or an object with \`content\` and an optional \`url\`. Give linked values text that describes their destination.

## Integration

Pass slot variables by name when including this component (\`detail_list__suffix_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots.

### Drupal

Pass the caller attributes as a plain array through \`detail_list__attributes\`. Supply a page-unique \`detail_list__id\` when the section needs an anchor.

\`\`\`twig
{{ include('emulsify-ui-kit:detail-list', {
  detail_list__attributes: attributes.toArray(),
  detail_list__id: 'workshop-details',
  detail_list__items: [
    { label: 'Cost'|t, values: ['Free'|t] },
  ],
}, with_context: false) }}
\`\`\`

### WordPress

Map the event fields to list terms and values. Use the suffix slot for a rendered note.

\`\`\`twig
{{ include('emulsify-ui-kit:detail-list', {
  detail_list__id: 'workshop-details',
  detail_list__items: [{ label: __('Cost', 'textdomain'), values: [price] }],
}, with_context: false) }}
\`\`\`

## Theming

Rows inherit the enclosing colorway when the colorway props are empty. Set \`--detail-list-rule\` on the containing element to override the rule color.

Structure keeps the responsive label and value layout, the compact spacing, and the linked value targets.

${componentStyling('detail-list')}

## Changes from 1.x

Detail List is new in 2.0.
`,
  },
};
