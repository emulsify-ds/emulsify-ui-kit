/**
 * @file Documents Tabs in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Tabs group related content and show one panel at a time when JavaScript is available.

Use Disclosure for one or a few short sections without their own headings.
Use Accordion when several heading buttons should independently expand their panels.
Use Offcanvas when a button should open a named dialog as a pane or modal.

For views with their own URLs, see the [navigation comparison in Tab Navigation](./?path=/docs/components-navigation-tab-navigation--docs).

### When to use

- Let readers switch between related views, such as daily and weekly schedules.
- Give each view a short, distinct label so readers can find the one they need.
- Group panels that make sense on their own, such as hours for different locations.

### When not to use

- Use Accordion when readers may want several panels open at once.
- Use Disclosure to reveal one or a few short optional sections without their own headings.
- Use Text with headings when readers need to follow steps in order.
- Use navigation links when each view leads to a separate page.

### Choose between Disclosure, Accordion, Tabs and Offcanvas

| Need | Component |
| --- | --- |
| Expand one or a few short sections without their own headings, using native controls that work without JavaScript. | [Disclosure](./?path=/docs/components-disclosure--docs). A shared name lets one open at a time in supporting browsers. |
| Expand related sections that each need a heading in the page outline. | [Accordion](./?path=/docs/components-accordion--docs). Offer Expand all when readers need it. |
| Switch between related panels from a single row of labels. | Tabs |
| Open supporting content in a named pane or modal dialog. | [Offcanvas](./?path=/docs/components-offcanvas--docs) |

## Anatomy & composition

A named tab list contains native buttons. Each button controls one panel, and the panel takes its accessible name from that button. The tab list and selected panel render visible. Inactive panels render with \`hidden="until-found"\`.

Pass introduction markup in \`tabs__text\` and panel markup in \`tabs__items[].content\` or \`tabs__panels_content\`. All three preserve the supplied content’s formatting.

| Markup input | Handling |
| --- | --- |
| \`tabs__items[].content\`, \`tabs__text\` | Markup, not formatted. Pass a render array or sanitized markup marked safe; plain strings are escaped. |

## Variants

**Tabs Alignment** moves the heading, introduction and bar together. The default is Center. Left aligns them to the inline start and Right to the inline end. These positions mirror in right-to-left text. Panels keep their content aligned to the inline start.

The bar fits its labels up to the section width. When the labels need more room, the row scrolls and the selected tab comes into view. Air and Classic use the same edge shadows as Table to show where more tabs are available.

Try **Show Heading** and **Show Introduction** with each alignment. **Many Tabs** increases the count from three to ten. **Long Labels** works with either set. Choose **Narrow** for **Tabs Width** to test scrolling.

The first three panels show opening hours, library services and building access. Turn on **With Components** to see a Teaser grid in Opening Hours, a Table and Media Box in Services, and an Accordion in Building Access.

Use **Tabs Background** to compare Plain, Gradient and Photo. **Container Colorway Variation** changes Tabs in all three previews. A gradient uses dark roles on its outer Container. Tabs uses the toolbar variation inside it, with a light veil behind the section in light mode. The gradient and photo belong to the preview.

Choose **Tabs Texture** to layer Waves, Blueprint, Dot Grid or Contour over the background. In Twig, pass \`tabs__texture\` as \`waves\`, \`blueprint\`, \`dot-grid\` or \`contour\`. It defaults to \`none\`. When the parent Container supplies a gradient or photo, set its \`container__texture\` instead so the pattern covers the whole section once.

The selected tab follows \`tabs__active\` on first paint, or the first tab when that input has no match. A matching URL fragment takes priority over that selection.

## Accessibility

Tab enters the list at the selected tab and then moves to the current panel. Left and Right Arrow move focus and select the next tab in that direction, wrapping at the ends. Home and End select the first or last tab. Up and Down Arrow preserve normal browser scrolling. [WAI-ARIA Tabs Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/)

The selected tab uses \`aria-selected\` and references its panel with \`aria-controls\`. Give each tab a short name and use stable IDs. The controls become operable when the behavior attaches. Without JavaScript, \`@media (scripting: none)\` hides the tab list and shows every panel under its heading in document order.

Inactive panels use \`hidden="until-found"\` and leave the tab order. In supporting browsers, Find in page and text-fragment links select a matching panel without moving focus to its tab. Safari added support for findable panels in 26.2. In browsers without support, activate a tab or follow a link to the panel ID. [Safari 26.2 release notes](https://webkit.org/blog/17640/webkit-features-for-safari-26-2/)

### Testing checklist

- Press Tab to reach the selected tab. Check Left and Right Arrow wrapping and Home and End. Press Tab again to enter the current panel.
- With a screen reader, verify the tab-list name, selected state, and the panel’s name.
- At 400% zoom, check that selecting a tab brings it and its focus ring fully into view.
- At 320px and 390px, scroll the row in both text directions. In Air and Classic, check that each shadow disappears at its edge. In forced colors, verify that you can distinguish the selection from keyboard focus.
- Check contrast for labels, selected states, and focus indicators in light and dark variations.
- Disable JavaScript and verify every panel remains available in reading order.
- In a browser with findable panel support, search for text in an inactive panel and verify its tab becomes selected. Use Tab to check that only the selected panel is in the tab order.

## Content guidelines

Use concise, distinct labels. Keep all panel content local so keyboard selection updates immediately. Provide a visible heading for the set or a specific \`tabs__label\`.

## Integration

**Link to a tab**

Click a tab or select it with Left, Right, Home or End, then copy the page URL. The fragment names the panel, for example \`#tabs-library-visit:panel:access\`. A tab ID or the ID of an element inside a panel also works. Opening the link reveals enclosing tabs and accordion items first and scrolls to the tab list without moving focus.

The last tab or individual accordion item you open supplies the fragment. Selecting a tab replaces the current history entry, so Back still returns to the previous page. Find in page leaves the URL alone.

In Storybook, open the canvas in a new tab and copy the iframe URL. The manager address stays the same. For sticky site headers and Drupal toolbars, set \`scroll-padding-block-start\` on the scroll container to their combined height.

In Drupal, derive \`tabs__id\` and item IDs from stable entity identifiers. Include the placement when an entity appears twice. Translated labels and row positions can change.

Pass slot variables by name when including this component (\`tabs__panels_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots. Panels leave their contents unformatted. Supply prose as a formatted text field or a Text component. Pass other rendered components directly. Use \`text__spacing: 'none'\` and \`text__width: 'full'\` for nested Text.

Use **Active Tab** in the story to set the initial selection to one of the first three panels. Follow a link to another panel to check that its fragment takes priority.

For composed panels, pass one item per tab with a stable \`id\`, a \`label\` and \`content: ''\` to satisfy the schema. In \`tabs__panels_content\`, embed \`@components/tabs/_tabs-panel.twig\` once per item in the same order. The partial supplies the panel’s ID, accessible name, classes, visibility and no-script heading. It uses \`tabs__panel__content\` unless you supply \`tabs__panel__body_content\`.

Pass the same \`tabs__id\` to both templates. If you change \`tabs__base_class\`, pass it to both as well. Set \`tabs__panel__heading_level\` one level below the visible heading, up to 6. Without a visible heading, use the set’s own heading level. Set \`tabs__panel__selected\` for the item matching \`tabs__active\` or for the first item when no ID matches.

In PHP Twig you can nest the embeds directly. In Twig.js, capture the panel loop before rendering Tabs, then pass the result as the \`tabs__panels_content\` variable.

\`\`\`twig
{% set items = [
  { id: 'hours', label: 'Hours', content: '' },
  { id: 'access', label: 'Access', content: '' },
] %}
{% embed 'emulsify-ui-kit:tabs' with {
  tabs__id: 'library',
  tabs__label: 'Visiting the library',
  tabs__items: items,
  tabs__active: 'access',
} only %}
  {% block tabs__panels_content %}
    {% for item in tabs__items %}
      {% embed '@components/tabs/_tabs-panel.twig' with {
        tabs__id: tabs__id,
        tabs__panel__id: item.id,
        tabs__panel__label: item.label,
        tabs__panel__heading_level: 2,
        tabs__panel__selected: item.id == tabs__active,
      } only %}
        {% block tabs__panel__body_content %}
          {{ include('emulsify-ui-kit:text', {
            text__content: tabs__panel__id == 'hours' ? 'Open daily at 9.' : 'Use the north ramp.',
            text__width: 'full',
            text__spacing: 'none',
          }, with_context: false) }}
        {% endblock %}
      {% endembed %}
    {% endfor %}
  {% endblock %}
{% endembed %}
\`\`\`

### Drupal

Build \`tab_items\` with the rendered field or safe processed text for each panel’s \`content\` key. Pass the rendered introduction field separately.

In a Drupal template, pass the CMS attributes as \`tabs__attributes: attributes.toArray()\` and isolate the component's context.

Provide a page-unique \`tabs__id\` and stable, unique \`id\` values for items. Tab IDs use \`tabs-{tabs__id}:tab:{id}\`. Panel IDs use \`tabs-{tabs__id}:panel:{id}\`. Link to a panel ID for a direct link. In the \`tabs__panels_content\` slot, give custom panels matching IDs, \`role="tabpanel"\`, \`aria-labelledby\`, and the \`tabs__panel\` and \`js-tabs__panel\` classes. Use \`tabindex="0"\` on the selected panel. Give the other panels \`hidden="until-found"\` and omit their \`tabindex\`. Include a heading with the \`tabs__panel-heading\` class for each panel’s no-JavaScript view.

\`\`\`twig
{{ include('emulsify-ui-kit:tabs', {
  tabs__attributes: attributes.toArray(),
  tabs__id: 'event-information',
  tabs__items: tab_items,
  tabs__label: 'Event information'|t,
  tabs__text: content.field_panels_intro,
}, with_context: false) }}
\`\`\`

For Paragraphs, configure the Tabs paragraph’s \`field_tabs\` to render Tab paragraphs in order. Each Tab has a required plain-text \`field_label\` visible to everyone who can see the Tab and a formatted \`field_body\`. Use a dedicated view mode for these children if they also appear outside Tabs.

The parent uses the same child ID for the tab list and the panel. Set \`active_id\` in preprocess to a value such as \`tab-42\` to select that child. The first item wins when the value is missing or unknown. The parent passes its stable ID and the selection through each child’s render array. Render this set once per page, or add a stable placement suffix to \`set_id\` for repeated instances.

\`paragraph--tabs.html.twig\`

\`\`\`twig
{{ { '#cache': content.field_tabs['#cache']|default({}) } }}
{% set set_id = 'visit-' ~ paragraph.id() %}
{% set items = [] %}
{% set children = [] %}
{% for child in content.field_tabs %}
  {% if child['#paragraph'] is defined %}
    {% set tab = child['#paragraph'] %}
    {% set items = items|merge([{
      id: 'tab-' ~ tab.id(), label: tab.field_label.value, content: '',
    }]) %}
    {% set children = children|merge([child]) %}
  {% endif %}
{% endfor %}
{% if items %}
  {% set active = active_id|default('') in items|column('id') ? active_id : items[0].id %}
  {% set panels %}
    {% for child in children %}
      {{ child|merge({
        '#tabs_id': set_id,
        '#tabs_selected': items[loop.index0].id == active,
      }) }}
    {% endfor %}
  {% endset %}
  {{ include('emulsify-ui-kit:tabs', {
    tabs__attributes: attributes.toArray(),
    tabs__id: set_id,
    tabs__label: 'Visitor information'|t,
    tabs__items: items,
    tabs__active: active,
    tabs__panels_content: panels,
  }, with_context: false) }}
{% endif %}
\`\`\`

\`paragraph--tab.html.twig\`

\`\`\`twig
{% embed '@components/tabs/_tabs-panel.twig' with {
  tabs__id: elements['#tabs_id'],
  tabs__panel__id: 'tab-' ~ paragraph.id(),
  tabs__panel__label: paragraph.field_label.value,
  tabs__panel__heading_level: 2,
  tabs__panel__selected: elements['#tabs_selected'],
  body: content.field_body,
} only %}
  {% block tabs__panel__body_content %}{{ body }}{% endblock %}
{% endembed %}
\`\`\`

### WordPress

In PHP, sanitize the introduction and each panel’s \`content\` with \`wp_kses_post()\`. Pass the results as \`intro_html\` and as the panel content in the item list, then capture each value in Twig.

Prepare the panels as items with stable IDs, labels, and rendered content, or fill the panels slot with composed panels. [Load component behaviors in WordPress](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal)

\`\`\`twig
{% set panels = [] %}
{% for item in tab_items %}
  {% set panel %}{{ item.content|raw }}{% endset %}
  {% set panels = panels|merge([item|merge({ content: panel })]) %}
{% endfor %}
{% set intro %}{{ intro_html|raw }}{% endset %}
{{ include('emulsify-ui-kit:tabs', {
  tabs__id: 'event-information',
  tabs__label: __('Event information', 'textdomain'),
  tabs__text: intro,
  tabs__items: panels,
}, with_context: false) }}
\`\`\`

## Theming

Tabs inherit the section’s colorway. The shared Container props set its width, texture, colorway and spacing. Set \`tabs__alignment\` to \`left\`, \`center\` or \`right\` to position the heading, introduction and bar.

Air puts the selected label on a tinted tile in a rounded glass bar. A single backdrop on the bar blurs textures, gradients and photos. A solid layer replaces it with reduced transparency or increased contrast. Classic keeps the bar square and leaves the tile out. A short 3px accent marks the selection in both skins. In forced colors, a system border under the selected label stays distinct from the focus ring. Panels have no fill, border or padding. A Teaser or Accordion inside a panel uses the same colors and glass settings as it would directly in the section.

Where the browser can animate the selection with scoped CSS anchors, the indicator slides between tabs. Otherwise it switches in place. The incoming panel fades in as the previous panel leaves the layout. Focusing the panel finishes the fade. Reduced motion keeps the fade and switches the indicator immediately.

Set \`--tabs-border-color\` for the bar’s hairline and \`--tabs-border-color-selected\` for the accent. Use \`--tabs-color\` for labels and icons and \`--tabs-background-color-hover\` for hover and keyboard focus. In Air, \`--tabs-background-color-selected\` sets the tile color.

Structure only keeps the scrolling row, the 48px minimum target height and the no-script view. A border in the text color marks the selected tab.

${componentStyling('tabs')}

## Changes from 1.x

Pass \`tabs__items\` in place of \`tabs\`. Each item's \`tab__label\`, \`tab__content\`, and optional \`tab__icon\` become \`label\`, \`content\`, and \`icon\`. Supply stable IDs and replace the former \`tab__content\` slot with \`tabs__panels_content\`. Remove \`tabs__display\` and selectors that depend on \`data-tabs-display\`. Use \`.tabs[data-tabs-alignment]\` for alignment overrides.
`,
  },
};
