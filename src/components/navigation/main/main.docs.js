/**
 * @file Documents Main in Storybook.
 */

import { componentStyling } from '../../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Main Menu presents the primary destinations in a named navigation landmark.

Use Link Group when you need a flat list of CTA links with an optional navigation landmark.
Use Social Navigation when the navigation landmark lists social profiles with text labels and decorative icons.

### When to use

- List the primary destinations that readers need across the site.
- Group related destinations under submenu controls that can open when someone needs them.
- Keep a navigation menu usable when its links outgrow the available width.

### When not to use

- Use Link Group for a short set of related destinations within a page section.
- Use Social Navigation for links to an organization's social profiles.
- Use Breadcrumbs to show the route back through the page's parent sections.
- Use Section Navigation for sibling or child pages within one section.

### Choose between Section Navigation, Main Navigation and Breadcrumbs

| Need | Component |
| --- | --- |
| Browse pages and branches in the current site section. | [Section Navigation](./?path=/docs/components-navigation-section--docs) |
| Reach primary destinations from across the site. | Main Navigation |
| See the current page’s ancestors and return to them. | [Breadcrumbs](./?path=/docs/components-navigation-breadcrumbs--docs) |

## Anatomy & composition

Main Menu builds on Base Navigation for the landmark, list and disclosures.

The navigation is a list of links. A parent with a destination keeps its link and has a separate submenu button. A parent without a destination displays its label in the submenu button.

## Variants

With scripting enabled, a menu configured to collapse on overflow first paints its top-level items on one row with submenu controls in place. The behavior measures whether the links fit and shows the compact Menu button if needed. In Header the row keeps the same height in both states. Main Navigation requests the root panel’s state through CTA’s disclosure events when the layout changes.

In the inline layout, opening a branch closes its siblings at the same level. The default dropdown starts under its own item. If the panel would cross the viewport edge, it aligns to the other end of the item. Both alignments follow the text direction.

Pressing outside the inline menu or moving focus out closes its panels. The first press still activates the outside control. In the compact layout, branches open independently so earlier items stay in place under your finger.

### Mega menu

Choose **Mega** in **Submenu Layout** or set \`main__submenu_layout\` to \`mega\`. On sites with several groups of destinations, readers can scan all the links after opening one disclosure. The panel has square corners and spans the viewport below Main or Header. Its contents follow the page content width. The panel scrolls when space below the bar runs out.

Give each item a \`title\` and an optional \`url\`. Nest children in \`below\`. A top item can also have a plain text \`description\` or use \`submenu_layout: 'dropdown'\` to keep a short list under its own button.

1. The top item's title links to its page when a destination exists. Its description follows.
2. Second-level groups use their titles as headings, linked when possible. Standalone links share a column at the first such link's position.
3. Third-level links and deeper lists stay visible under their parent. The grid fits two, three or four columns as space increases.

Try **Explore**, then **Visit**. The first panel enters and the next set of links fades in over the stationary surface. **Help** keeps its dropdown. At narrow widths the compact menu restores the original item order and nested disclosure buttons.

## Accessibility

Enter and Space activate the focused disclosure. Tab and Shift+Tab move through links and controls in document order. Escape closes the nearest open submenu and returns focus to its button. When scripting is disabled, links stack and child lists stay open. Disclosure buttons become operable when the behavior attaches. [WAI-ARIA Disclosure Navigation](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/)

Assign a distinct navigation landmark name and unique IDs. \`aria-expanded\` reports each disclosure state, and \`aria-current\` identifies the current page. The component adapts to available width by moving from inline navigation to its compact disclosure. Keep normal Tab order when composing it into a header.

### Testing checklist

- In Mega, tab through the overview and every group. Check that Escape returns to the top disclosure and that the last link scrolls into view.
- Open two sibling branches in turn. Check the panel position in both writing directions, then press empty page space and an outside link.
- Use the keyboard to test Tab, Enter, Space, and Escape with the navigation inline and compact. Check focus when a focused link moves into the compact menu.
- With a screen reader, check landmark and control names, expanded states, and the current-page link.
- At 400% zoom, confirm all links remain reachable through the compact menu.
- Check link, disclosure icon, and focus contrast in both light and dark variations.
- Disable JavaScript and confirm links and child lists remain available.

## Content guidelines

Choose short names that describe the destinations. Give each top-level category a distinct label.

## Integration

### Drupal

Configure the Drupal menu block to load at least three levels and expand the branches that supply children. To include deeper lists, increase the depth and preserve their \`below\` arrays in preprocess.

Pass the CMS attribute map with \`main__attributes: attributes.toArray()\` and isolate the component's context with \`with_context: false\`.

Pass a unique \`main__id\` when rendering multiple instances and set \`main__items\` to the plain menu tree from the preprocess example in Base Navigation. Supply an id or key for each item to keep its submenu ID stable when items are reordered. Drupal attaches the Base, Main, and CTA libraries through their component IDs.

\`\`\`twig
{{ include('emulsify-ui-kit:main', {
  main__attributes: attributes.toArray(),
  main__items: kit_menu_items,
  main__label: 'Main navigation'|t,
  main__toggle_label: 'Menu'|t,
  main__submenu_label: 'submenu'|t,
}, with_context: false) }}
\`\`\`

### WordPress

Prepare a nested menu tree using the same plain item shape as Base Navigation. Use a stable ID per submenu. Load the built CTA, Base, and Main scripts after the behavior shim. [Load component behaviors in WordPress](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal)

\`\`\`twig
{{ include('emulsify-ui-kit:main', {
  main__id: 'main-nav',
  main__items: primary_items,
  main__label: __('Main navigation', 'textdomain'),
  main__toggle_label: __('Menu', 'textdomain'),
  main__submenu_label: __('submenu', 'textdomain'),
}, with_context: false) }}
\`\`\`

## Theming

The menu inherits the active colorway. Air uses floating panel glass. Classic uses a bordered layer. Use \`--main-nav-panel-background\` to override the fill. Mega panels keep square corners when a project sets \`--main-border-radius-panel\` for dropdowns. Changing \`main__base_class\` replaces the \`main-nav\` block and its element classes. The shared \`base-menu\` and \`base-menu__*\` classes still provide the common navigation styles.

Submenus and the compact panel fade in and out. Air scales dropdowns from the trigger and mega panels from the top center. Classic slides panels 4px. With reduced motion only the fade runs.

Structure keeps the inline and compact layouts, disclosure states, and a readable system surface behind each open inline panel.

${componentStyling('main')}

## Changes from 1.x

Use \`main__items\` in new templates. The legacy items alias still accepts an existing menu tree. Main Menu responds to its available width. Submenus open with disclosure buttons.
`,
  },
};
