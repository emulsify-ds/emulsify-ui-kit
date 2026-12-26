/**
 * @file Documents Footer in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Footer brings site branding, grouped links, social profiles, and legal information into one page-level landmark. Use Header for the page banner or Logo for branding alone.

### When to use

- Repeat site information and secondary navigation below the main content.
- Group related links with headings or present a compact band of links.
- Identify a parent organization and link to its required policies.

### When not to use

- Use Header for primary navigation or site search.
- Use Link Group for a collection of links within page content.

## Anatomy & composition

Logo renders the default branding. Base Navigation renders one named landmark for all menu groups. Social Navigation names its own landmark. The legal line and the optional named parent organization section sit below the main band. The identifier appears when \`footer__identifier_text\` is supplied.

## Variants

Row places branding, menu links, and social links in a band that wraps. Menu headings remain available to assistive technology. Columns places branding alongside headed menu groups and stacks the content in narrow containers. Choose the group's place in the page outline with \`footer__menu_heading_level\`, which defaults to 2.

## Accessibility

Place one Footer after the page's main landmark and outside sectioning elements so browsers expose it as contentinfo. Give the footer menu and social navigation distinct labels. Links follow the markup order and work without JavaScript.

### Testing checklist

- Confirm that the page has one contentinfo landmark and that navigation landmarks have distinct names.
- Tab through the links in reading order and check that focus stays visible.
- At 320 CSS pixels and 400% zoom, check wrapping and access to every link.
- Check text, icons, borders, and focus in light and dark variations and in forced colors.

## Content guidelines

Use concise menu and link labels, meaningful logo alternative text, and a short description or address. Use the identifier for a parent organization or shared affiliation.

## Integration

Supply menu groups as \`{ heading, items: [{ title, url }] }\` objects. Pass \`footer__logo\` with non-empty \`src\` and \`alt\` strings for the Logo. Include \`url\` to link it and \`width\` and \`height\` for its intrinsic dimensions. Omit the object or pass null when the site has no logo.

Set \`footer__text\` for plain text such as an address. Pass \`footer__social_items\` as \`{ title, url, icon }\` objects and legal or identifier links as \`{ title, url }\` objects. An identifier URL links the identifier text to the parent organization.

Pass rendered markup through the \`footer__branding_content\`, \`footer__navigation_content\`, or \`footer__suffix_content\` slot. These slots preserve the supplied formatting. When replacing the menu, supply a complete named navigation component built on Base Navigation.

### Drupal

In theme preprocess, collect each visible footer menu block's title and accessible links into a group. Use the [menu-tree preprocess in Base Navigation](https://github.com/emulsify-ds/emulsify-ui-kit/blob/release-2.x/src/components/navigation/base/base.docs.js) to turn the links into strings. Preserve the source blocks' access checks and cache metadata on the assembled render array. Prepare social links from a menu or theme settings. [Drupal menu-tree builder](https://api.drupal.org/api/drupal/core%21lib%21Drupal%21Core%21Menu%21MenuLinkTree.php/11.x)

Pass the groups and social links from preprocess to the page template. Convert caller attributes to a plain map and translate fixed text in the theme.

\`\`\`twig
{{ include('emulsify-ui-kit:footer', {
  footer__attributes: attributes.toArray(),
  footer__id: 'site-footer',
  footer__layout: 'columns',
  footer__logo: site_logo_url ? {
    src: site_logo_url,
    alt: site_logo_link_label,
    url: path('<front>'),
  } : null,
  footer__menus: footer_menu_groups,
  footer__nav_label: 'Footer'|t,
  footer__social_items: footer_social_items,
  footer__social_label: 'Social media'|t,
  footer__legal_text: footer_copyright,
  footer__legal_links: footer_legal_links,
}, with_context: false) }}
\`\`\`

### WordPress

Register menu locations for each group. In PHP, look up each assigned Timber menu by location and pass its first level into the view context. [Timber menus](https://timber.github.io/docs/v2/guides/menus/)

\`\`\`php
$locations = [
  'footer-explore' => __('Explore', 'textdomain'),
  'footer-resources' => __('Resources', 'textdomain'),
];
$context['footer_menu_groups'] = [];
foreach ($locations as $location => $heading) {
  $menu = \\Timber\\Timber::get_menu_by('location', $location, ['depth' => 1]);
  if (!$menu || !$menu->items) {
    continue;
  }
  $context['footer_menu_groups'][] = [
    'heading' => $heading,
    'items' => array_map(static fn ($item) => [
      'title' => (string) $item->title(),
      'url' => (string) $item->link(),
    ], $menu->items),
  ];
}
\`\`\`

Render the Footer outside the page's main element. Pass the logo and other optional content from the theme context.

\`\`\`twig
{% include 'emulsify-ui-kit:footer' with {
  footer__id: 'site-footer',
  footer__layout: 'columns',
  footer__logo: site_logo_url ? {
    src: site_logo_url,
    alt: site_logo_link_label,
    url: site.url,
  } : null,
  footer__menus: footer_menu_groups,
  footer__nav_label: __('Footer', 'textdomain'),
  footer__social_items: footer_social_items,
  footer__social_label: __('Social media', 'textdomain'),
  footer__legal_text: footer_copyright,
  footer__legal_links: footer_legal_links,
} only %}
\`\`\`

## Theming

Footer inherits the enclosing Container’s colors. To select a separate colorway, wrap the whole footer in a Container with \`container__colorway\`, \`container__colorway__variation\`, \`container__width: 'full'\` and \`container__spacing: 'none'\`. Keep the footer outside the main element. The width controls the inner layout and defaults to wide. The background layers a subtle gradient over Container’s Waves texture. Both use the active colorway’s texture color.

Structure keeps the responsive link groups, wrapping, and keyboard target sizes on a neutral surface.

${componentStyling('footer')}

## Changes from 1.x

New in 2.0.
`,
  },
};
