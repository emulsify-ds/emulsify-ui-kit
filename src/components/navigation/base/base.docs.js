/**
 * @file Documents Base in Storybook.
 */

export default {
  description: {
    component: `
## Overview

Base Menu builds a named navigation landmark from a tree of links.

## Anatomy & composition

The landmark contains a list of links and, when enabled, disclosure buttons. Use the item content slot to supply complete list items.

## Variants

The top level can be ordered or unordered. Enable either the menu toggle or submenu disclosures for nested navigation.

## Accessibility

Buttons use native Enter and Space activation. Escape closes the nearest open disclosure and returns focus to its button. Without JavaScript, the links and child lists remain visible. [WAI-ARIA Disclosure Navigation](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/)

The named navigation landmark contains native lists, links, and disclosure buttons. Each button controls its own panel and reports its state with \`aria-expanded\`. Tab and Shift+Tab move through the visible links and buttons in order. Provide distinct labels and stable menu IDs when multiple instances appear on the page.

### Testing checklist

- Use the keyboard to tab through the root and submenu controls, activate them with Enter and Space, and verify focus returns to the controlling button on Escape.
- With a screen reader, check the named navigation landmark, nested lists, disclosure states, and current page.
- At 400% zoom, verify that labels wrap and that deeper links remain reachable.
- Check contrast for links, disclosure icons, and focus indicators in light and dark themes.
- Disable JavaScript and check that the destinations and child lists remain visible.

## Content guidelines

Choose a list name that helps users distinguish it from the other navigation landmarks. Use short labels and meaningful destinations.

## Integration

Pass slot variables by name when including this component (\`base__items_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots.

### Drupal

Supply a stable, page-unique ID for each menu. An item's id or key stabilizes its submenu ID when its position changes.

In the theme's menu preprocess hook, walk every level to convert Url objects and attributes. Treat non-link and button routes as empty destinations so the shared menu can still render the title and any submenu.

\`\`\`php
function my_theme_preprocess_menu(array &$variables): void {
  $plainAttributes = static fn ($value): array =>
    $value instanceof \\Drupal\\Core\\Template\\Attribute ? $value->toArray() : ($value ?? []);
  $normalize = static function (array $items) use (&$normalize, $plainAttributes): array {
    $result = [];
    foreach ($items as $key => $item) {
      $url = $item['url'] ?? '';
      $linkAttributes = $plainAttributes($item['link_attributes'] ?? []);
      if ($url instanceof \\Drupal\\Core\\Url) {
        $linkAttributes += $plainAttributes($url->getOption('attributes'));
        $url = $url->isRouted() && in_array($url->getRouteName(), ['<nolink>', '<button>'], true)
          ? ''
          : $url->toString();
      }
      $plain = array_intersect_key($item, array_flip([
        'id', 'key', 'current', 'is_active', 'in_active_trail',
        'aria_label', 'submenu_label', 'modifiers',
      ]));
      $plain['title'] = (string) ($item['title'] ?? $item['text'] ?? '');
      $plain['url'] = (string) $url;
      $plain['attributes'] = $plainAttributes($item['attributes'] ?? []);
      $plain['link_attributes'] = $linkAttributes;
      $plain['below'] = $normalize($item['below'] ?? $item['children'] ?? []);
      $result[$key] = $plain;
    }
    return $result;
  };
  $variables['kit_menu_items'] = $normalize($variables['items']);
}
\`\`\`

\`\`\`twig
{{ include('emulsify-ui-kit:base', {
  base__attributes: attributes.toArray(),
  base__id: 'footer-nav',
  base__items: kit_menu_items,
  base__label: 'Footer navigation'|t,
  base__submenu_label: 'submenu'|t,
}, with_context: false) }}
\`\`\`

### WordPress

Map Timber menu items recursively in PHP before rendering. Read each item's title, link, and children as title, url, and below. Supply an empty URL for a menu grouping without a destination. [Load component behaviors in WordPress](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal)

\`\`\`twig
{{ include('emulsify-ui-kit:base', {
  base__id: 'footer-nav',
  base__label: __('Footer navigation', 'textdomain'),
  base__items: footer_items,
}, with_context: false) }}
\`\`\`

\`\`\`php
$mapMenu = static function ($items) use (&$mapMenu): array {
  $result = [];
  foreach ($items as $item) {
    $result[] = [
      'id' => (string) $item->id,
      'title' => (string) $item->title(),
      'url' => (string) $item->link(),
      'current' => (bool) $item->current,
      'below' => $mapMenu($item->children()),
    ];
  }
  return $result;
};
$menu = \\Timber\\Timber::get_menu('footer');
$context['footer_items'] = $menu ? $mapMenu($menu->items) : [];
\`\`\`

## Theming

Links and controls inherit the active theme. Set the local \`--base-menu-toggle-background\` to customize the toggle surface. Base Menu and Main Menu keep the shared \`base-menu\` and \`base-menu__*\` classes when you change the component's base class.

## Changes from 1.x

The shared menu remains available by Twig path. Its toggles use CTA, native hidden state, and stable IDs derived from the menu and item paths.
`,
  },
};
