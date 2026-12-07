/**
 * @file Documents Jump Menu in Storybook.
 */

import { componentStyling } from '../../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Jump Menu gives readers an “On this page” list of links to headings or sections on the current page. Readers can follow a link to jump directly to its destination. The menu marks the section in view while they scroll.

### When to use

- Give readers a list of headings on a long article or help page.
- Use the bar for a long page built from three or more distinct sections with short labels.

### When not to use

- Leave out the menu when readers can scan the page’s few sections without it.
- Use the list when section labels are too long to scan in one row.
- Use Section Navigation to help readers find other pages in the same site section.

### Choose between Jump Menu and Section Navigation

| Need | Component |
| --- | --- |
| Jump to headings on the current page. | Jump Menu, list layout |
| Jump between the sections of a long page made of components. | Jump Menu, bar layout |
| Browse pages and branches in the current site section. | [Section Navigation](./?path=/docs/components-navigation-section--docs) |

## Anatomy & composition

Base Navigation supplies the landmark and its list of links. The heading names the landmark and defaults to “On this page”. The list keeps the destinations visible as links so readers can scan them and jump with a single activation.

Place one bar within the same layout parent as all of its target sections so it can stay sticky throughout the page. Include it between an introduction such as Hero and the sections it links to. A page can have multiple lists. Give each one a unique \`jump_menu__id\` and a distinct landmark heading.

\`\`\`twig
<main>
  {{ include('emulsify-ui-kit:jump-menu', {
    jump_menu__layout: 'bar',
    jump_menu__targets: 'sections',
  }, with_context: false) }}
  {{ page_sections }}
</main>
\`\`\`

## Variants

Choose the target source and the layout independently.

- **Headings** is the default target mode. It scans level 2 and 3 headings in \`jump_menu__source\`, which defaults to \`main\`. Set \`jump_menu__levels: 'h2'\` to list level 2 only.
- **Sections** scans elements matching \`jump_menu__section_selector\`, which defaults to \`[data-jump-menu-label]\`. Set \`data-jump-menu-label\` to the link text on each section. If a matching section has no label there, the menu tries \`aria-label\`, the text referenced by \`aria-labelledby\`, then the first heading inside it.
- **List** is the default layout and suits formatted text. It stacks its links, with level 3 entries under their level 2 heading. Put it in an existing sidebar or above the content on narrow pages. The list stays sticky after enhancement.
- **Bar** puts its links in a single horizontal row and omits level 3 links. Base Navigation shows a scroll button on each edge that has more links and keeps the current link clear of both buttons. The native scrollbar is available without enhancement. The bar stays sticky at every width when the viewport is at least 32rem tall. Set \`jump_menu__sticky: false\` to keep it in the page flow. The bar spans its container. Set \`jump_menu__width\` to \`narrow\`, \`content\`, \`wide\` (the default), or \`full\` to align its heading and links with the rest of the page.

Pass \`jump_menu__items\` to supply links in document order. Each item takes a \`title\` and a fragment \`url\`, such as \`{ title: 'Eligibility', url: '#eligibility' }\`. The optional \`level\` defaults to 2. Give every destination the matching ID. Both a supplied and a generated menu need at least \`jump_menu__min_items\` links. The default is two. Hidden targets and anything inside \`[data-jump-menu-ignore]\` are skipped during scanning.

A supplied menu works without JavaScript. Its bar still sticks and uses a CSS estimate of its height to leave room above each jump destination. A menu that scans the page stays hidden until the script has collected enough links.

## Accessibility

The menu uses ordinary fragment links and preserves existing target IDs. It generates a unique ID when a target needs one. Focus moves to the destination after a jump and Tab continues from there. After enhancement, a focused section shows a 40 × 4 px rail at its top edge that uses the system Highlight color in forced colors. For a supplied menu without JavaScript, give each destination \`tabindex="-1"\` so native jumps can focus it.

The section in view has a visible indicator and \`aria-current="true"\` on its link. If page scrolling changes the current section while another bar link has keyboard focus, the focused link stays visible and the bar reveals the current link after focus leaves. The bar uses the browser’s native \`scroll-target-group\` and \`:target-current\` where supported, with root scroll padding to clear the sticky bar. The list can use native tracking when it sits beside the content. An IntersectionObserver tracks the section where native tracking is unavailable, including when a sticky list overlaps the content.

### Testing checklist

- Tab to a link and press Enter. Check that the destination gets focus below the sticky menu and that Tab continues from there.
- Scroll through the page and to the end. Check that the current link follows the section and that an overflowing bar brings it clear of both scroll buttons.
- Focus each link and use the scroll buttons at narrow widths. Check right-to-left direction and verify that a focused button stays visible at its boundary.
- Confirm the landmark name and current link with a screen reader.
- Check reflow at 320 CSS pixels and 400% zoom, plus focus, scrollbar, and current marker in light, dark, and forced colors.
- Disable JavaScript. Verify that supplied links still work, a bar stays sticky where space permits, and a menu that scans the page stays hidden.

## Content guidelines

Use the bar for at least three sections. Give each link one to three words in the same order as the section headings, and make the label recognizable at its destination. Use the list for formatted text with longer headings and subsections. Supply stable IDs for destinations you link to from other pages.

## Integration

### Drupal

In node preprocess, walk the paragraphs in the Sections field in order. Use a **Show in jump menu** boolean to let editors select sections. Pass an optional menu label or fall back to the paragraph heading. Pass the translated paragraphs visible to the current reader as \`$sections\` and retain the field’s cache metadata.

\`\`\`php
$variables['jump_menu_items'] = [];
foreach ($sections as $paragraph) {
  if (!$paragraph->hasField('field_show_in_jump_menu') || !$paragraph->field_show_in_jump_menu->value) {
    continue;
  }
  $menu_label = $paragraph->hasField('field_jump_menu_label')
    ? trim((string) $paragraph->field_jump_menu_label->value)
    : '';
  $heading = $paragraph->hasField('field_heading')
    ? trim((string) $paragraph->field_heading->value)
    : '';
  $title = $menu_label ?: $heading;
  if ($title !== '') {
    $variables['jump_menu_items'][] = [
      'title' => $title,
      'url' => '#section-' . $paragraph->id(),
    ];
  }
}
\`\`\`

Pass the same paragraph ID to the section’s ID prop, for example \`banner__id: paragraph.id()\`. Container prefixes the ID with \`section-\` so it matches the menu link. Place the include directly between Hero and the sections in the node template. A wrapper around only the menu ends its sticky range at that wrapper’s bottom. If the bar is itself a paragraph, render it without per-item wrappers so its sticky parent spans all the targets.

\`\`\`twig
{{ content.field_hero }}
{{ include('emulsify-ui-kit:jump-menu', {
  jump_menu__layout: 'bar',
  jump_menu__targets: 'sections',
  jump_menu__items: jump_menu_items,
  jump_menu__heading: 'On this page'|t,
}, with_context: false) }}
{{ content.field_sections }}
\`\`\`

To generate links in the browser, set \`jump_menu__targets: 'sections'\` and pass the label through each section’s attributes, for example \`media_box__attributes: { 'data-jump-menu-label': label }\`.

### WordPress

Use \`parse_blocks()\` to walk the selected section blocks in post order. Use each block’s HTML anchor as the fragment destination and its heading or a short editor-provided label as the title. Pass that plain list to Timber as \`jump_menu_items\`. To generate the menu in the browser, render \`data-jump-menu-label\` on each section instead. Load the built Jump Menu behavior after the behavior shim. [Load component behaviors outside Drupal](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal)

\`\`\`twig
{{ include('emulsify-ui-kit:jump-menu', {
  jump_menu__layout: 'bar',
  jump_menu__targets: 'sections',
  jump_menu__items: jump_menu_items|default([]),
  jump_menu__heading: __('On this page', 'textdomain'),
}, with_context: false) }}
\`\`\`

## Theming

Set \`--jump-menu-sticky-top\` on the document root for a bar so it sets both the sticky offset and the root’s scroll padding. For a list, you can scope the offset to an ancestor shared by the menu and its destinations. Allow for the full height of a sticky header. In Drupal, account for the toolbar on the document root with \`--jump-menu-sticky-top: calc(var(--site-header-height) + var(--drupal-displace-offset-top, 0px))\`.

The bar uses an opaque themed surface so links stay legible while the page scrolls underneath. Use \`--jump-menu-bar-block-size\` as the bar’s estimated height before enhancement, and \`--jump-menu-bar-z-index\` to coordinate its stacking with a sticky header. The behavior measures the rendered height to keep fragment destinations clear.

The bar uses its surface for Base's \`--base-scroll-control-background\` so the edge of each button fades into the row.

${componentStyling('jump-menu')}

## Changes from 1.x

New in 2.0.
`,
  },
};
