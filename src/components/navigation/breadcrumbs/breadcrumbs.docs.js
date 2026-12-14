/**
 * @file Documents Breadcrumbs in Storybook.
 */

import { componentStyling } from '../../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Breadcrumbs show the current page's location in the site hierarchy.

Use Pager for links between pages of search results or other ordered collections.

### When to use

- Show how a page sits beneath several levels of a site, such as Home, Services, and Libraries.
- Give readers direct links back to the parent sections of a deeply nested page.

### When not to use

- Use Pager for movement between pages of search results.
- Use Main Navigation to link to the site's main areas from across the site.
- Use Section Navigation when readers need to browse sibling or child pages in the current section.

### Choose between Section Navigation, Main Navigation and Breadcrumbs

| Need | Component |
| --- | --- |
| Browse pages and branches in the current site section. | [Section Navigation](./?path=/docs/components-navigation-section--docs) |
| Reach primary destinations from across the site. | [Main Navigation](./?path=/docs/components-navigation-main--docs) |
| See the current page’s ancestors and return to them. | Breadcrumbs |

## Anatomy & composition

Breadcrumbs supplies its ordered list items to Base Navigation.

An ordered list begins with the highest-level ancestor. The final item identifies the current page.

## Variants

The trail stays on one row. When it overflows, it starts at the current page and the previous button reveals earlier links. Without JavaScript, the trail scrolls horizontally with its native scrollbar.

## Accessibility

The landmark defaults to “Breadcrumb”. Ancestors use native links when a URL is available, and the final item has \`aria-current="page"\`. Separators are decorative.

The trail is a native navigation list and the current location is plain text. Give each ancestor a descriptive name. Links and the current location remain available without JavaScript.

### Testing checklist

- Use the keyboard to tab through the ancestor links and follow them with Enter. Check that the current page adds no tab stop.
- With a screen reader, confirm the breadcrumb landmark name, list order, and current page announcement.
- At 400% zoom, check that the current page is visible on load and that focusing each ancestor keeps it clear of the scroll buttons.
- Check the order and directional button names in a right-to-left layout.
- Check contrast for trail text, links, and their focus indicators in light and dark variations.

## Content guidelines

Use short page titles and preserve the site's ancestor order.

## Integration

### Drupal

Pass the CMS attribute map with \`breadcrumbs__attributes: attributes.toArray()\` and isolate the component's context with \`with_context: false\`.

Pass core's \`breadcrumb\` array as \`breadcrumbs__items\`, with text and an optional URL string on each item. When adding items in preprocess, convert Url objects to strings. Include the current page as the last item.

\`\`\`twig
{{ include('emulsify-ui-kit:breadcrumbs', {
  breadcrumbs__attributes: attributes.toArray(),
  breadcrumbs__items: breadcrumb,
  breadcrumbs__label: 'Breadcrumb'|t,
}, with_context: false) }}
\`\`\`

### WordPress

Build a plain list of ancestors with text and optional URL strings. Include the current page last.

\`\`\`twig
{{ include('emulsify-ui-kit:breadcrumbs', {
  breadcrumbs__label: __('Breadcrumb', 'textdomain'),
  breadcrumbs__items: [
    { text: __('Home', 'textdomain'), url: site.url },
    { text: post.title },
  ],
}, with_context: false) }}
\`\`\`

## Theming

The trail inherits text, link, and focus colors from the active colorway. Use a shared Container around it when the page needs a width or background.

Structure keeps the trail on a single scrolling row with separators, link targets, and a plain-text current page.

${componentStyling('breadcrumbs')}

## Changes from 1.x

Use \`breadcrumbs__items\` as the canonical input. The single-row trail uses Base Navigation’s scroll controls. Replace layout overrides for 1.x’s mobile disclosure and scroll wrapper with the shared Base hooks.
`,
  },
};
