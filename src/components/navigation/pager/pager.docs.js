/**
 * @file Documents Pager in Storybook.
 */

import { componentStyling } from '../../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Pager helps users move through a list of results spread across several pages. Place it after the current results, for example below a Grid of Teaser previews.

Use Breadcrumbs when the links describe the current page’s location in the site hierarchy.

### When to use

- Help readers jump among numbered pages of an ordered collection, such as search results.
- Provide previous and next links when the result set only supplies adjacent pages.

### When not to use

- Use Breadcrumbs to show where the current page sits in the site hierarchy.
- Use Gallery controls to move through the images within one gallery.

## Anatomy & composition

Pager supplies its page links and controls to Base Navigation.

A navigation landmark contains optional first and previous links, numbered pages, and optional next and last links.

## Variants

Use a full pager for numbered links and a mini pager when Views only provides adjacent pages. Ellipses indicate omitted page numbers.

## Accessibility

The landmark defaults to “Pagination”. The current page has \`aria-current="page"\`. Directional controls have visually hidden labels and visible symbols, and all links remain in the normal tab order.

Use a distinct landmark label when the page includes more than one pager. Native destinations work without JavaScript. Send users to the page named or implied by each link.

### Testing checklist

- Use the keyboard to tab through the available page and directional links and follow them with Enter.
- With a screen reader, verify first, previous, next, and last labels, the current-page announcement, and the landmark name.
- At 400% zoom, verify wrapped page links remain in reading order and operable.
- Check contrast for directional icons, page indicators, and visible focus in light and dark variations.

## Content guidelines

Keep the same order and number range across the results pages. Give multiple pagers distinct landmark names.

## Integration

### Drupal

Pass the CMS attribute map with \`pager__attributes: attributes.toArray()\` and isolate the component's context with \`with_context: false\`.

Convert the nested link attributes in core's \`items\` to plain maps in preprocess and pass that result as \`pager__items\`. Map \`current\` to \`pager__current\` and \`ellipses\` to \`pager__ellipses\`. Views can supply its current page in \`pager__items.current\` when it omits the numbered page array. Set \`pager__label\` for a distinct navigation label.

\`\`\`twig
{{ include('emulsify-ui-kit:pager', {
  pager__attributes: attributes.toArray(),
  pager__items: pager_items,
  pager__current: current,
  pager__ellipses: ellipses,
  pager__label: 'Pagination'|t,
  pager__next_label: 'Next page'|t,
}, with_context: false) }}
\`\`\`

### WordPress

Map your query's pagination to a current page and a page-number-to-link map. Map the earlier and later page links to the previous and next keys.

\`\`\`twig
{{ include('emulsify-ui-kit:pager', {
  pager__current: current_page,
  pager__items: { pages: page_links, next: { href: next_page_url } },
  pager__label: __('Pagination', 'textdomain'),
  pager__next_label: __('Next page', 'textdomain'),
}, with_context: false) }}
\`\`\`

## Theming

Pager uses the active colorway's text, link, and focus roles. The links wrap at narrow widths.

Structure keeps the links large enough to activate, marks the current page with a border, and mirrors the directional glyphs in right-to-left layouts.

${componentStyling('pager')}

## Changes from 1.x

Use the prefixed props as the canonical inputs. The current page is a text marker. Use Show Previous, Show Next, and Show First and Last in the Pager story to preview different sets of directional links. The story uses examples in \`pager.component.yml\`.
`,
  },
};
