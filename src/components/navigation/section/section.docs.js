/**
 * @file Documents Section Navigation in Storybook.
 */

import { componentStyling } from '../../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Section Navigation helps readers move between pages within one part of a site. It keeps neighboring pages visible, opens the current branch, and marks the current page.

### When to use

- Give readers a way to move between related documentation, service, or department pages.
- Show the current branch of a tree up to three levels deep next to the page content.

### When not to use

- Use Main Navigation for primary destinations available from across the site.
- Use Breadcrumbs to show the path back through the current page’s ancestors.

### Choose between Section Navigation, Main Navigation and Breadcrumbs

| Need | Component |
| --- | --- |
| Find a sibling or child page in the current section. | Section Navigation |
| Reach primary destinations from across the site. | Main Navigation |
| See the current page’s ancestors and return to them. | Breadcrumbs |

## Anatomy & composition

Section Navigation builds on Base Navigation for the named landmark, nested lists, and CTA disclosure. The optional \`section__heading\` appears above the controls and names the landmark. Pass \`section__heading_url\` to link that heading to the section landing page. Without a heading, \`section__label\` names the landmark.

Pass a plain tree in \`section__items\`. Give each item a title and destination. Mark the current page with \`current: true\` and its ancestors with \`in_active_trail: true\`. Supply child items in \`below\`. The component keeps up to three levels and shows children only on the active branch.

Place the navigation before the page content in a two-column layout. Grid can give the content the wider second track and stack the columns when space is limited. In this example, \`page_content\` holds the rendered page content.

\`\`\`twig
{% set section_columns %}
  <div>
    {{ include('emulsify-ui-kit:section', {
      section__id: 'documentation-section',
      section__heading: documentation_title,
      section__heading_url: documentation_url,
      section__items: documentation_pages,
    }, with_context: false) }}
  </div>
  <div>{{ page_content }}</div>
{% endset %}
{{ include('@layout/grid/grid.twig', {
  grid__columns: 2,
  grid__type: 'focus',
  grid__column_focus: 2,
  grid__content: section_columns,
}, with_context: false) }}
\`\`\`

## Variants

The list is always visible when the landmark has at least 360 CSS pixels of inline space. Below that width, the list starts closed behind the “In this section” button. An open list stays available until a reader closes it, leaves the landmark, or the layout changes. With JavaScript disabled, the list is visible at every width.

## Accessibility

The current page carries \`aria-current="page"\`, a start bar, and bold text. Keep visible focus on links and on the disclosure button. In the compact layout, Enter or Space toggles the list, and Escape closes it from the button or the list and returns focus to the button. Tab and Shift+Tab follow the visible links in source order.

Set a stable \`section__id\` for each instance and distinguish its name from the site navigation and breadcrumb landmarks. Choose a \`section__heading_level\` that fits the page outline.

### Testing checklist

- Confirm the landmark name comes from its heading or fallback label and the current page is announced as current.
- Use Tab, Enter, Space, and Escape to open, browse, and close the compact list. Verify its expanded state and focus return.
- Resize a narrow container with the list open and closed. Check where focus lands if the focused control becomes hidden.
- Check 320 CSS pixels, 400% zoom, both theme variations, and forced colors. Confirm the current-page marker and focus indicators remain visible.
- Disable JavaScript and verify the links in the active branch remain reachable.

## Content guidelines

Use the section name as the heading and link it to its landing page when readers need that route. Use the published page titles for item labels. Keep the current page and its siblings in the supplied branch.

## Integration

### Drupal

Place a menu block beside the page content. Configure its initial level to start at the section and its depth to three. Use the menu-tree preprocess in Base Navigation to convert URL objects and attributes to plain data. Preserve the menu's active trail. Set \`current\` on the item for the current page when preparing the tree. Drupal attaches Section, Base Navigation, and CTA through their component IDs.

\`\`\`twig
{{ include('emulsify-ui-kit:section', {
  section__id: 'services-section',
  section__attributes: attributes.toArray(),
  section__heading: section_title,
  section__heading_url: section_url,
  section__items: kit_menu_items,
  section__label: 'Section navigation'|t,
  section__toggle_label: 'In this section'|t,
}, with_context: false) }}
\`\`\`

### WordPress

Use the current section’s Timber menu subtree. Follow Base Navigation’s Timber mapping and set \`in_active_trail\` on ancestors of the current item. For a page tree, map the same hierarchy used by \`wp_list_pages()\` to item titles, URL strings, and children before rendering. Load the built CTA, Base, and Section scripts after the behavior shim. [Load component behaviors in WordPress](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal)

\`\`\`twig
{{ include('emulsify-ui-kit:section', {
  section__id: 'services-section',
  section__heading: section_title,
  section__heading_url: section_url,
  section__items: section_items,
  section__label: __('Section navigation', 'textdomain'),
  section__toggle_label: __('In this section', 'textdomain'),
}, with_context: false) }}
\`\`\`

## Theming

Section Navigation inherits the surrounding theme. Place it within a themed Container to change the palette. Indentation and rules show the list levels, and the current page has a contrasting start bar.

${componentStyling('section')}

## Changes from 1.x

New in 2.0.
`,
  },
};
