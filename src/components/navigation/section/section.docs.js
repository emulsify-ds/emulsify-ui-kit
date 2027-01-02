/**
 * @file Documents Section Navigation in Storybook.
 */

import { componentStyling } from '../../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Section Navigation helps readers move between pages within one part of a site. It shows up to three levels, opens the current branch, and lets readers expand other branches as needed.

For a single set of related pages, see the [navigation comparison in Tab Navigation](./?path=/docs/components-navigation-tab-navigation--docs).

### When to use

- Give readers a way to move between related documentation, service, or department pages.
- Show a tree up to three levels deep next to the page content.

### When not to use

- Use Main Navigation for primary destinations available from across the site.
- Use Breadcrumbs to show the path back through the current page’s ancestors.
- Use Jump Menu to link to headings or sections on the current page.

### Choose between Section Navigation, Main Navigation and Breadcrumbs

| Need | Component |
| --- | --- |
| Browse pages and branches in the current site section. | Section Navigation |
| Reach primary destinations from across the site. | [Main Navigation](./?path=/docs/components-navigation-main--docs) |
| See the current page’s ancestors and return to them. | [Breadcrumbs](./?path=/docs/components-navigation-breadcrumbs--docs) |

### Choose between Jump Menu and Section Navigation

| Need | Component |
| --- | --- |
| Jump to headings on the current page. | [Jump Menu](./?path=/docs/components-navigation-jump-menu--docs), list layout |
| Jump between the sections of a long page made of components. | [Jump Menu](./?path=/docs/components-navigation-jump-menu--docs), bar layout |
| Browse pages and branches in the current site section. | Section Navigation |

## Anatomy & composition

Section Navigation builds on Base Navigation for the named landmark, nested lists, and CTA disclosures. The optional \`section__heading\` appears above the controls and names the landmark. Pass \`section__heading_url\` to link that heading to the section landing page. Without a heading, \`section__label\` names the landmark.

Pass a plain tree in \`section__items\`. Give each item a title and destination. Mark the current page with \`current: true\` and its ancestors with \`in_active_trail: true\`. Supply child items in \`below\`. Branches with visible children have a chevron button. A parent with a destination keeps a separate link.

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

The top-level list is always visible when the landmark has at least 360 CSS pixels of inline space. Below that width, it starts closed behind the “In this section” button and closes when focus leaves the landmark. Branches in the active trail start open. Other branches start closed and have their own buttons. Each branch keeps its state when a parent closes or focus leaves. With JavaScript disabled, all three levels are visible at every width.

## Accessibility

The current page carries \`aria-current="page"\`, a start bar, and bold text. Enter and Space activate the focused disclosure button. Escape closes the nearest open disclosure and returns focus to its button. Tab and Shift+Tab follow the visible links and buttons in source order.

Set a stable \`section__id\` for each instance and distinguish its name from the site navigation and breadcrumb landmarks. Choose a \`section__heading_level\` that fits the page outline.

### Testing checklist

- Confirm the landmark name comes from its heading or fallback label and the current page is announced as current.
- Use Tab, Enter, Space, and Escape to open, browse, and close the compact list and each branch. Verify the expanded states and focus return.
- Confirm the active branch starts open and the other branches open from their buttons.
- Close a branch, then close and reopen one of its parents. Check that the branch stays closed.
- Resize a narrow container with the list open and closed. Check where focus lands if the focused control becomes hidden.
- Check 320 CSS pixels, 400% zoom, both colorway variations, and forced colors. Confirm the current-page marker and focus indicators remain visible.
- Disable JavaScript and verify the links in every branch remain reachable.

## Content guidelines

Use the section name as the heading and link it to its landing page when readers need that route. Use the published page titles for item labels. Set an item’s \`submenu_label\` to provide the complete translated name of its separate branch button.

## Integration

### Drupal

Place a menu block beside the page content. Configure its initial level to start at the section and its depth to three. Enable **Expand all menu links** so Drupal supplies every branch at those levels. Use the menu-tree preprocess in Base Navigation to convert URL objects and attributes to plain data. Preserve the menu's active trail. Set \`current\` on the item for the current page when preparing the tree. Drupal attaches the Section stylesheet and the Base Navigation and CTA behaviors through their component IDs.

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

Use the current section’s Timber menu subtree. Follow Base Navigation’s Timber mapping and set \`in_active_trail\` on ancestors of the current item. For a page tree, map the same hierarchy used by \`wp_list_pages()\` to item titles, URL strings, and children before rendering. Load the built CTA and Base Navigation scripts after the behavior shim. [Load component behaviors in WordPress](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal)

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

Section Navigation inherits the surrounding colorway. Place it within a Container with its own colorway to change the palette. Indentation and guide lines of different widths form an open rail, and a soft highlight and contrasting start bar mark the current page.

Submenus fade in and out as the arrow turns. Air keeps the list in place and Classic slides it 4px. With reduced motion the list fades and the arrow changes direction immediately.

Structure keeps the tree layout, rail widths, current-page marker, and disclosure targets.

${componentStyling('section')}

## Changes from 1.x

New in 2.0.
`,
  },
};
