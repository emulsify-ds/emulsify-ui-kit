/**
 * @file Documents Resource List in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Resource List groups links to reports, guides, downloads, or other related materials in a section.

Use Detail List when facts belong in a main content section as a description list with one or more values per label.
Use Aside when supporting facts belong in a labeled complementary landmark with optional actions around a compact description list.

### When to use

- Group reports or guides about one subject under a shared heading.
- List downloads with dates, file types, or sizes to help readers choose.

### When not to use

- Use Detail List for facts associated with labels, such as contact details.
- Use Link Group for a handful of shortcuts that need no file metadata.
- Use Teaser when a destination needs a summary or image to explain what it contains.

## Anatomy & composition

The container holds an optional heading and one list. Each item has a plain link and can show its resource type and publication date above the link. File details appear with the title inside the link.

## Variants

Omit metadata for a compact list of links. Use the shared container width, spacing, and colorway props to fit the surrounding layout.

## Accessibility

Choose a heading level that fits the page outline. Give the section a page-unique \`resource_list__id\` to associate it with its heading. Link text includes any supplied file format and size, such as “Annual report (PDF, 2 MB)”.

Pair a localized date label with an ISO date in \`datetime\`. An ISO date supplied as the label also provides a machine-readable date. A localized date label alone appears as plain text.

Resources use native links in list order, with file information in the same link name. Links and the optional heading render without JavaScript. Provide meaningful titles, valid destinations, and a machine-readable date when available.

### Testing checklist

- Use the keyboard to tab through each resource in order and follow the links with Enter.
- With a screen reader, verify the list, optional section name, and each link name including supplied file details.
- At 400% zoom, confirm that long titles and metadata wrap in reading order.
- Check contrast for titles, metadata, and visible link focus in light and dark variations.

## Content guidelines

Give each resource a descriptive title. Add file format and size when they help people decide whether to open a download. Keep category labels short and use a consistent date format.

## Integration

### Drupal

Map resource fields to plain values. Each item needs a title and destination URL. Pass the caller's attributes to the outer container through \`resource_list__attributes\`.

\`\`\`twig
{{ include('emulsify-ui-kit:resource-list', {
  resource_list__heading: 'Community reports'|t,
  resource_list__id: 'community-reports',
  resource_list__items: resources,
  resource_list__attributes: attributes.toArray(),
}, with_context: false) }}
\`\`\`

Use the same prefixed prop when calling the SDC by ID. For a PHP component render array, pass \`$attributes->toArray()\` under \`#props\`.

### WordPress

Map each media or link field to a resource record with at least title and URL.

\`\`\`twig
{{ include('emulsify-ui-kit:resource-list', {
  resource_list__heading: __('Community reports', 'textdomain'),
  resource_list__items: resources,
}, with_context: false) }}
\`\`\`

## Theming

The section inherits its surrounding colorway by default. Supply the shared colorway props to choose a named colorway and its light or dark variation. The Base stylesheet provides link underline and focus styles.

Structure keeps the list and metadata layout, wraps long titles and metadata, and preserves the link target size.

${componentStyling('resource-list')}

## Changes from 1.x

Resource List is new in 2.0.
`,
  },
};
