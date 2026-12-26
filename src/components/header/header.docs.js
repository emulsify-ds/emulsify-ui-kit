/**
 * @file Documents Header in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  story: { inline: false, iframeHeight: '400px' },
  description: {
    component: `
## Overview

Header renders the page banner with branding, primary navigation, and optional site search.

### When to use

- Place the site's brand and primary navigation in a consistent banner across pages.
- Keep the same primary links available in a drawer when the banner is narrow.
- Include a site search alongside the primary navigation when readers need both.

### When not to use

- Use Page Title for the title and context of the current page.
- Use Logo for a brand mark in a footer.
- Use Main Navigation to add a primary menu to an existing header.

## Anatomy & composition

Logo supplies the default branding, Main Navigation renders the links, and Search provides an optional form. Offcanvas presents the same navigation when the header becomes compact. The named slots can replace the branding or navigation, supply a search form, or replace Search altogether.

Supply rendered content with its own formatting in the branding, navigation, search region, and search form slots.

## Variants

With scripting enabled, the first paint reserves a single row for the inline navigation from the large container breakpoint. A narrower header reserves room for the drawer’s Menu button. Search starts closed behind its button. The buttons become operable when their behaviors attach. When scripting is disabled, the links and the full search form remain inline.

Set \`header__submenu_layout\` to \`mega\` to open a panel with square corners across the viewport below the bar. The default is \`dropdown\`. In the preview, choose **Mega** under **Submenu Layout** to see the panel over a Hero.

Each \`header__items\` entry takes a \`title\`, optional \`url\` and nested \`below\` items. A top item can add a plain text \`description\` after its title or set \`submenu_layout: 'dropdown'\` for a short list. [Main Navigation](./?path=/docs/components-navigation-main--docs) groups the links into columns. The drawer keeps the nested disclosures in either layout.

## Accessibility

Point \`header__skip_target\` to the page's main landmark and put \`tabindex="-1"\` on that landmark so it receives focus. The skip link is visible on keyboard focus. Without JavaScript, the navigation and search form remain available inline. Escape closes the modal dialog and returns focus to Menu. [Bypass blocks](https://www.w3.org/WAI/WCAG22/Understanding/bypass-blocks.html) · [Modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)

Opening an inline Main submenu, a Language dropdown or Search closes the other panels in the same Header. The previous panel closes immediately. Switching between mega panels fades just the content. Opening the compact drawer also closes the floating panels. Inside the drawer, branches stay independent.

Place a clear label on each navigation landmark. Native links remain in the tab order, and menu and search disclosures respond to Enter and Space. When the header is composed into a sticky layout, scroll to confirm the header leaves the focused control visible.

### Testing checklist

- Activate the skip link, use the compact menu and search with the keyboard, and check where focus returns after Escape.
- With a screen reader, check landmark names, disclosure states, the active page, and the modal title.
- At 400% zoom, verify the compact layout keeps navigation, search, and the skip link reachable.
- Check contrast for link text, icons, and keyboard focus against the header and dialog surfaces in light and dark variations.
- Disable JavaScript and verify the inline navigation and search form can still be used.

## Content guidelines

Give the logo descriptive alternative text and use concise navigation labels. Translate the skip, menu, and search labels for the site language.

## Integration

Pass \`header__logo\` with non-empty \`src\` and \`alt\` strings for the default branding. Include \`url\` to link it and \`width\` and \`height\` for its intrinsic dimensions. Omit the object or pass null when the site has no logo.

Pass slot variables by name when including this component (\`header__branding_content\`, \`header__navigation_content\`, \`header__search_content\`, \`header__search_form_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots.

### Drupal

In a Drupal template, pass the CMS attributes as \`header__attributes: attributes.toArray()\` and isolate the component's context.

For a mega menu, set the Drupal menu block depth to at least three levels and expand its branches so the template receives their children.

Supply a page-unique \`header__id\` to prefix the navigation, dialog, and search IDs. Pass a plain menu tree as \`header__items\` using the preprocess example in Navigation Base and a rendered Form API form through \`header__search_form_content\` when needed. Load the Main Navigation and shared menu toggle, Offcanvas, Search, and Header behaviors through the theme.

\`\`\`twig
{{ include('emulsify-ui-kit:header', {
  header__attributes: attributes.toArray(),
  header__id: 'site-header',
  header__items: kit_menu_items,
  header__logo: site_logo_url ? {
    src: site_logo_url,
    alt: site_logo_link_label,
    url: path('<front>'),
  } : null,
  header__search_form_content: search_form|default(null) ? search_form|render : null,
  header__menu_label: 'Menu'|t,
  header__skip_label: 'Skip to main content'|t,
}, with_context: false) }}
\`\`\`

### WordPress

Map the site logo URL and alt text and a plain nested menu tree in the Timber context. [Load component behaviors in WordPress](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal)

\`\`\`twig
{{ include('emulsify-ui-kit:header', {
  header__id: 'site-header',
  header__items: primary_items,
  header__logo: site_logo_url ? {
    src: site_logo_url,
    alt: site.name,
    url: site.url,
  } : null,
  header__menu_label: __('Menu', 'textdomain'),
  header__skip_label: __('Skip to main content', 'textdomain'),
}, with_context: false) }}
\`\`\`

## Theming

Header and its dialog inherit the enclosing Container’s colors. To select a separate colorway, wrap the whole header in a Container with \`container__colorway\`, \`container__colorway__variation\`, \`container__width: 'full'\` and \`container__spacing: 'none'\`. Keep the skip link’s target on the main content. The header applies \`color-scheme: var(--clr-scheme)\` to match native controls to its background. Choose a \`--header-background\` that suits the current scheme. Use \`--header-border\` for the separator.

Structure keeps the responsive navigation and drawer, the Search panel placement, and the skip link available at first paint.

${componentStyling('header')}

## Changes from 1.x

Use \`header__branding_content\`, \`header__navigation_content\`, and \`header__search_content\` in place of the old slot names. Pass linked branding in \`header__logo\` and navigation data in \`header__items\`. The inline and compact layouts use a single navigation instance.
`,
  },
};
