export default {
  description: {
    component: `
## Overview

Pager helps users move through a list of results spread across several pages.

## Anatomy & composition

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
- Check contrast for directional icons, page indicators, and visible focus in light and dark themes.

## Content guidelines

Keep the same order and number range across the results pages. Give multiple pagers distinct landmark names.

## Drupal usage

Pass the CMS attribute map with \`pager__attributes: attributes.toArray()\` and isolate the component's context with \`with_context: false\`.

Pass Drupal's pager data as \`pager__items\`, \`pager__current\`, and \`pager__ellipses\`. Views can supply its current page in \`pager__items.current\` when it omits the numbered page array. Set \`pager__label\` for a distinct navigation label.

## Theming

Pager uses the active theme's text, link, and focus roles. The links wrap at narrow widths.

## Changes from 1.x

Use the prefixed props as the canonical inputs. The current page is a text marker. The five Storybook configurations now use examples in \`pager.component.yml\`.
`,
  },
};
