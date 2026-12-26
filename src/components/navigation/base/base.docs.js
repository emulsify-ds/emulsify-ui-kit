/**
 * @file Documents the internal Base Navigation component.
 */

import { componentStyling } from '../../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Base Navigation supplies the named landmark and list for Section Navigation, Main Navigation, Breadcrumbs, Pager, Social Navigation and labelled Link Group. It is hidden from Storybook and page builders that honor \`noUi\`. Place an extender on the page.

### When to use

- Extend Base Navigation when a component needs a named navigation landmark and an ordered or unordered list.
- Extend it to build navigation with nested links that open through submenu buttons.
- Enable scrolling for one row whose links need to stay together, such as Breadcrumbs or the Jump Menu bar.

### When not to use

- Use Main Navigation for a ready-to-place site menu that adapts to the space available.
- Use Section Navigation for a ready-to-place tree of pages within one section.
- Use Breadcrumbs for a page's ancestor trail.
- Use Pager for links between results pages.
- Use List for related items that need list semantics without a navigation landmark.
- Keep the native layout for menus that collapse or lists whose items can wrap.

## Anatomy & composition

Pass a tree in \`base__items\` or complete list items in \`base__items_content\`. Set \`base__max_levels\` to a positive integer to cap the rendered item tree. The top list counts as the first level. The default \`null\` renders all levels. Use \`base__prefix_content\` and \`base__suffix_content\` for markup before and after the list. The optional root disclosure wraps the list in its controlled panel.

Supply rendered markup with its own formatting in the items, prefix, and suffix slots.

## Variants

The top level can be ordered or unordered. Set \`base__collapse_menu\` to add a root disclosure and \`base__collapse_submenus\` to add submenu buttons. CTA owns each panel’s expanded state. With the default settings, Base closes disclosures when focus leaves the menu and resets descendant disclosures when their parent closes.

- Set \`base__compact_width\` to a positive integer in CSS pixels to make the root toggle respond to the landmark’s own width. Below the threshold, the root starts closed. At or above it, Base keeps the list open and hides the root button. Enable \`base__collapse_menu\` to use this option.
- Set \`base__submenu_start\` to \`active-trail\` to open a branch when its parent item or a rendered descendant marks the current page or sets \`in_active_trail\`. This mode preserves submenu choices when focus leaves the landmark or a parent closes. The compact root still closes when focus leaves the landmark. The default \`closed\` starts each submenu closed and resets it with the default dismissal behavior.

Section Navigation uses these options with a three-level limit. Main Navigation measures its inline links to decide when to switch layouts.

Set \`base__scroll_overflow: true\` to wrap the top-level list in a horizontal scroller. Set \`base__scroll_start: 'end'\` to show the inline end when the behavior attaches. The default is \`start\`. Use \`base__scroll_previous_label\` and \`base__scroll_next_label\` to translate “Show previous menu items” and “Show next menu items”.

The \`js-menu__scroller\` hook identifies the scrolling element. The \`data-menu-scroll-state\` attribute marks the measured landmark as \`none\`, \`start\`, \`end\`, or \`both\`. Previous reveals items toward the inline start and Next reveals items toward the inline end. The same controls follow reading direction in right-to-left layouts.

## Accessibility

Buttons use native Enter and Space activation. Escape closes the nearest open disclosure and returns focus to its button. Without JavaScript, the links and child lists remain visible. [WAI-ARIA Disclosure Navigation](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/)

The named navigation landmark contains native lists, links, and disclosure buttons. Each button controls its own panel and reports its state with \`aria-expanded\`. Tab and Shift+Tab move through the visible links and buttons in order. Provide distinct labels and stable menu IDs when multiple instances appear on the page.

The scrolling row preserves the links' keyboard order. It moves a focused link clear of the edge controls and keeps a focused scroll button in place at its boundary. With JavaScript disabled, the row has a native scrollbar. Touch users can still swipe the enhanced row.

For floating menus, pass \`data-menu-exclusive\` in \`base__attributes\`. Use the string \`"true"\` for a dropdown or \`inline\` to limit the behavior to \`data-menu-mode="inline"\`. Opening a branch closes its siblings. Pressing outside dismisses the menu without taking focus from the target. Leave the attribute out for independent branches.

### Testing checklist

- Use the keyboard to tab through the root and submenu controls, activate them with Enter and Space, and verify focus returns to the controlling button on Escape.
- When using a compact width, resize the landmark in both directions and check that focus moves to an available control if its previous target becomes hidden.
- In active-trail mode, verify the current branch starts open and submenus retain their state after closing a parent or leaving the landmark.
- With a screen reader, check the named navigation landmark, nested lists, disclosure states, and current page.
- With scrolling enabled, use each button, Tab and Shift+Tab through the links, and verify that the focused control stays visible at the boundary. Repeat in right-to-left and forced colors.
- At 400% zoom, verify that every link remains reachable.
- Check contrast for links, disclosure icons, and focus indicators in light and dark variations.
- Disable JavaScript and check that the destinations and child lists remain visible.

## Content guidelines

Choose a list name that helps users distinguish it from the other navigation landmarks. Use short labels and meaningful destinations.

## Integration

Include Base by ID from the extender’s Twig template and pass its BEM block and list content or data. Set \`base__label\` or point \`base__attributes['aria-labelledby']\` at a heading. Use a stable ID when enabling disclosures.

Use a bubbling \`emulsify:menu-reveal\` event to show a link within an enhanced row. Dispatch it on the link. Base moves its own scroller to uncover the link while preserving the document's scroll position.

\`\`\`js
link.dispatchEvent(new CustomEvent('emulsify:menu-reveal', { bubbles: true }));
\`\`\`

The scroll behavior runs in \`base.js\` under \`Drupal.behaviors.emulsifyMenu\` and the \`emulsify-menu\` once key.

### Drupal

Drupal attaches \`base.css\` and \`base.js\` through Base and the shared disclosure script through each CTA include. An item’s ID or key stabilizes its submenu ID when its position changes.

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
  base__base_class: 'footer-nav',
  base__id: 'footer-nav',
  base__items: kit_menu_items,
  base__label: 'Footer navigation'|t,
  base__submenu_label: 'submenu'|t,
}, with_context: false) }}
\`\`\`

### WordPress

Include Base by its installed ID from the extender template. Load the built Base stylesheet after the kit’s Base stylesheet. Load the built CTA and Base scripts after the behavior shim. Map Timber menu items recursively in PHP before rendering. Read each item's title, link, and children as title, url, and below. Supply an empty URL for a menu grouping without a destination. [Load component behaviors in WordPress](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal)

\`\`\`twig
{{ include('emulsify-ui-kit:base', {
  base__base_class: 'footer-nav',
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

Base styles reset the list and hide collapsed disclosure panels and icon-only button labels. The shared \`base-menu\` and \`base-menu__*\` classes and \`js-menu\` hooks remain alongside the extender’s BEM classes. Put visual styles in the extender’s stylesheet. The opt-in scroll controls have shared styling and inherit \`--base-scroll-control-background\`, which defaults to the colorway background role. Set the hook to the row's surface color when the row sits on a different background.

In Air and Classic, scroll controls fade in and out as more items come into view. When a link gains focus, the controls clear its focus ring immediately.

Structure keeps the disclosure and scroll states, the scroll control targets and focus rings, and readable system surfaces for the controls and clipped links.

${componentStyling('base')}

## Changes from 1.x

Include Base by component ID from an extender. Its toggles use CTA, native hidden state, and stable IDs derived from the menu and item paths. Move old prefix and suffix blocks to the declared slots.
`,
  },
};
