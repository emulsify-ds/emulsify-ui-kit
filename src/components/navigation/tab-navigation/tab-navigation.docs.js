/**
 * @file Documents Tab Navigation in Storybook.
 */

import { componentStyling } from '../../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Tab Navigation links pages about the same subject. For example, an editor can move from an article to its edit form or revision history. Each destination has its own URL.

### When to use

- Put the same links in the same order above each account form.
- Give editors a second row for pages within the current task.

### When not to use

- Use Tabs when all the panels are already on the page.
- Use Section Navigation for a tree of pages that readers can expand.

### Choose the right navigation

| What readers need to do | Component |
| --- | --- |
| Switch between panels on this page. | [Tabs](./?path=/docs/components-tabs--docs) |
| Visit another page about the same thing. | Tab Navigation |
| Jump to a heading or section on this page. | [Jump Menu](./?path=/docs/components-navigation-jump-menu--docs) |
| Browse pages in a section of the site. | [Section Navigation](./?path=/docs/components-navigation-section--docs) |

## Anatomy & composition

Pass a flat list of Base Navigation items in \`tab_navigation__items\` and an optional second list in \`tab_navigation__secondary_items\`. Each link needs a plain-text \`title\` and a URL string in \`url\`. Supply extra link attributes in \`link_attributes\`. Each row has its own navigation landmark and scroll controls. Empty rows disappear.

Set \`current: true\` on the link to this page. When that link is in the second row, set \`in_active_trail: true\` on its parent in the first row. Both links look selected. Only one points to the current page.

## Variants

\`tab_navigation__alignment\` positions both rows. The default \`left\` aligns them to the inline start, \`center\` centers them and \`right\` aligns them to the inline end. Start and end reverse in right-to-left text.

## Accessibility

The landmark names default to “Page tabs” and “Secondary page tabs”. Set \`tab_navigation__label\` and \`tab_navigation__secondary_label\` to distinguish these rows from the other navigation on the page.

Each row is a list of links. Tab and Shift+Tab move through the links and scroll buttons. Enter follows a link. There are no tab roles, arrow-key shortcuts or panels. Base Navigation brings the current link into view and keeps focused links clear of the scroll buttons. Without JavaScript, each row still scrolls natively.

### Testing checklist

- Listen for each landmark name and a single current page. Check \`aria-current="page"\` on that link and \`aria-current="true"\` on its parent.
- Tab through both rows in both directions. Check the focus ring and the current marker in light, dark and forced colors.
- At 320 CSS pixels and 400% zoom, swipe each row and try its scroll buttons. Check that the other row stays put. Repeat in right-to-left text.
- Turn off JavaScript and follow links at both ends of each row.

## Content guidelines

Use short, distinct labels such as “View”, “Edit” and “Revisions”. Show only destinations the reader can open. Link “Delete” to a confirmation page if you include it.

## Integration

### Drupal

Enable both levels in one local tasks block so the theme can identify the parent of the current page. Drupal omits a row with only one visible task. Keep the block in place to retain its cache metadata.

In your theme’s \`.theme\` file, replace \`my_theme\` with the theme’s machine name. \`Element::children()\` sorts by \`#weight\` and \`Element::isVisibleElement()\` checks \`#access\`, including access result objects. Apply \`localized_options\` to a copy of the URL to keep query strings, fragments and link attributes.

\`\`\`php
function my_theme_preprocess_menu_local_tasks(array &$variables): void {
  $row = static function (array $tasks, bool $hasActiveChild = FALSE): array {
    $items = [];
    foreach (\\Drupal\\Core\\Render\\Element::children($tasks, TRUE) as $key) {
      $task = $tasks[$key];
      if (!\\Drupal\\Core\\Render\\Element::isVisibleElement($task) || !isset($task['#link'])) {
        continue;
      }
      $link = $task['#link'];
      $url = clone $link['url'];
      $url->mergeOptions($link['localized_options'] ?? []);
      $active = !empty($task['#active']);
      $items[] = [
        'title' => (string) $link['title'],
        'url' => $url->toString(),
        'link_attributes' => $url->getOption('attributes') ?? [],
        'current' => $active && !$hasActiveChild,
        'in_active_trail' => $active && $hasActiveChild,
      ];
    }
    return $items;
  };

  $secondary = $row($variables['secondary'] ?? []);
  $hasActiveChild = in_array(TRUE, array_column($secondary, 'current'), TRUE);
  $variables['page_tabs'] = $row($variables['primary'] ?? [], $hasActiveChild);
  $variables['secondary_page_tabs'] = $secondary;
}
\`\`\`

In \`menu-local-tasks.html.twig\`, replace the component prefix with your theme’s machine name.

\`\`\`twig
{{ include('emulsify-ui-kit:tab-navigation', {
  tab_navigation__attributes: attributes.toArray(),
  tab_navigation__items: page_tabs,
  tab_navigation__secondary_items: secondary_page_tabs,
  tab_navigation__label: 'Page tabs'|t,
  tab_navigation__secondary_label: 'Secondary page tabs'|t,
}, with_context: false) }}
\`\`\`

### WordPress

On a single post, add View and Edit to the Timber context when the reader can edit that post. Request the raw edit URL so the template escapes it once.

\`\`\`php
$post_id = get_queried_object_id();
$edit = get_edit_post_link($post_id, 'raw');
$context['page_tabs'] = $edit ? [
  ['title' => __('View', 'textdomain'), 'url' => get_permalink($post_id), 'current' => true],
  ['title' => __('Edit', 'textdomain'), 'url' => $edit],
] : [];
\`\`\`

\`\`\`twig
{{ include('emulsify-ui-kit:tab-navigation', {
  tab_navigation__items: page_tabs,
  tab_navigation__label: __('Post tasks', 'textdomain'),
}, with_context: false) }}
\`\`\`

Load the built Base Navigation and CTA scripts after the [WordPress behavior shim](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal).

## Theming

The first row shares the Tabs bar and accent. Air uses a glass bar and a tinted tile for the current link. Classic keeps the bar square. The marker stays in place while the page loads. The second row sits 8px below, with smaller links and an accent under the current link.

Base Navigation matches its scroll controls to the row’s surface. In forced colors the accent uses Highlight. Structure only draws a line in the text color under each current link.

${componentStyling('tab-navigation')}

## Changes from 1.x

New in 2.0.
`,
  },
};
