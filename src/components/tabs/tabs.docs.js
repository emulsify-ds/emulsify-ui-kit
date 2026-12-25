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
| Show one related panel at a time while keeping every label visible. | Tabs |
| Open supporting content in a named pane or modal dialog. | [Offcanvas](./?path=/docs/components-offcanvas--docs) |

## Anatomy & composition

A named tab list contains native buttons. Each button controls one panel, and the panel takes its accessible name from that button. The tab list and selected panel render visible. Inactive panels render with \`hidden="until-found"\`.

Pass introduction markup in \`tabs__text\` and panel markup in \`tabs__items[].content\` or \`tabs__panels_content\`. All three preserve the supplied content’s formatting.

| Markup input | Handling |
| --- | --- |
| \`tabs__items[].content\`, \`tabs__text\` | Markup, not formatted. Pass a render array or sanitized markup marked safe; plain strings are escaped. |

## Variants

The \`horizontal-plain\` display takes its selection marker from the skin. In Air the selected tab rises out of a padded glass panel. When the tabs outgrow the track, they scroll in one row. A fade marks each edge with more tabs beyond it. The selected tab scrolls into view on load and on selection. Classic underlines the selected tab and wraps the list when space is tight.

**Tabs Alignment** centers the labels by default. Choose Left or Right to move the group within the row. The heading, introduction and panels stay in place. In right-to-left text the start and end positions mirror.

Switch tabs to compare a gallery schedule built with Text with Media, a list of library services with icons, and directions built with Text. Turn on **With Components** to try a Teaser grid, Media Box and Accordion.

Use **Tabs Background** to compare Plain, Gradient and Photo. **Container Colorway Variation** changes Tabs in all three previews. A gradient uses dark roles on its outer Container. Tabs uses the toolbar variation inside it, with a light veil behind the heading and labels in light mode. The gradient and photo belong to the preview.

Choose **Tabs Texture** to layer Waves, Blueprint, Dot Grid or Contour over the background. In Twig, pass \`tabs__texture\` as \`waves\`, \`blueprint\`, \`dot-grid\` or \`contour\`. It defaults to \`none\`. When the parent Container supplies a gradient or photo, set its \`container__texture\` instead so the pattern covers the whole section once.

The selected tab follows \`tabs__active\` on first paint, or the first tab when that input has no match. A matching URL fragment takes priority over that selection.

## Accessibility

Tab enters the list at the selected tab and then moves to the current panel. Left and Right Arrow move focus and select the next tab in that direction, wrapping at the ends. Home and End select the first or last tab. Up and Down Arrow preserve normal browser scrolling. [WAI-ARIA Tabs Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/)

The selected tab uses \`aria-selected\` and references its panel with \`aria-controls\`. Give each tab a short name and use stable IDs. The controls become operable when the behavior attaches. Without JavaScript, \`@media (scripting: none)\` hides the tab list and shows every panel under its heading in document order.

Inactive panels use \`hidden="until-found"\` and leave the tab order. In supporting browsers, Find in page and text-fragment links select a matching panel without moving focus to its tab. Safari added support for findable panels in 26.2. In browsers without support, activate a tab or follow a link to the panel ID. [Safari 26.2 release notes](https://webkit.org/blog/17640/webkit-features-for-safari-26-2/)

### Testing checklist

- Use the keyboard to use Tab to reach the selected tab, then check Left and Right Arrow wrapping and Home and End. Tab onwards into the current panel.
- With a screen reader, verify the tab-list name, selected state, and the panel’s name.
- At 400% zoom, check that Air brings the selected tab into view, Classic wraps the list and the focus ring stays visible in both directions.
- In Air at 320px and 390px, scroll from start to end in both text directions. The fade switches sides and disappears when the row fits. In forced colors, check the selection outline and keyboard focus.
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

Turn on **With Components** in the Tabs story to switch between a Teaser grid, a Media Box and an Accordion. Use **Active Tab** to check the initial selection.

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

Tabs inherit the active light or dark variation. The shared Container props set the width, texture, colorway and spacing. Use \`tabs__alignment\` for the row of tabs.

Air uses the inverse colorway roles for the panel and the selected label. Both surfaces frost the background over textures, gradients and photos. Reduced transparency gives both a solid fill. Curved corners join them where CSS shapes are supported. The tab slides in browsers that animate scoped CSS anchors. Other browsers, including Firefox, draw the selection in place. Forced colors mark the selection with a system outline inside the separate keyboard focus ring.

Air and Classic tint the label background on hover and keyboard focus. The incoming panel fades in as soon as selection changes. The previous panel leaves the layout immediately. Focusing the new panel finishes the fade. With reduced motion the panel still fades and the selection marker changes position immediately.

Set \`--tabs-border-color\` on an ancestor for the panel edge in Air or the rule below the list in Classic. Use \`--tabs-border-color-selected\` for the optional raised tab edge or Classic underline. The fills use \`--tabs-background-color-selected\` and \`--tabs-background-color-hover\`. Set \`--tabs-color\` to override the label and icon color.

Without the skin, structure keeps the wrapping tablist, 48-pixel targets, selected-tab underline, and panel visibility, including the view without JavaScript.

${componentStyling('tabs')}

## Changes from 1.x

Pass \`tabs__items\` in place of \`tabs\`. Each item's \`tab__label\`, \`tab__content\`, and optional \`tab__icon\` become \`label\`, \`content\`, and \`icon\`. Supply stable IDs and replace the former \`tab__content\` slot with \`tabs__panels_content\`.
`,
  },
};
