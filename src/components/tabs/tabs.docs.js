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

The horizontal list wraps onto additional lines in a narrow container. The selected tab follows \`tabs__active\` on first paint, or the first tab when that input has no match. The behavior honors a URL fragment that points to a tab or panel.

## Accessibility

Tab enters the list at the selected tab and then moves to the current panel. Left and Right Arrow move focus and select the next tab in that direction, wrapping at the ends. Home and End select the first or last tab. Up and Down Arrow preserve normal browser scrolling. [WAI-ARIA Tabs Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/)

The selected tab uses \`aria-selected\` and references its panel with \`aria-controls\`. Give each tab a short name and use stable IDs. The controls become operable when the behavior attaches. Without JavaScript, \`@media (scripting: none)\` hides the tab list and shows every panel under its heading in document order.

Inactive panels use \`hidden="until-found"\` and leave the tab order. In supporting browsers, Find in page and text-fragment links select a matching panel without moving focus to its tab. Safari added support for findable panels in 26.2. In browsers without support, activate a tab or follow a link to the panel ID. [Safari 26.2 release notes](https://webkit.org/blog/17640/webkit-features-for-safari-26-2/)

### Testing checklist

- Use the keyboard to use Tab to reach the selected tab, then check Left and Right Arrow wrapping and Home and End. Tab onwards into the current panel.
- With a screen reader, verify the tab-list name, selected state, and the panel’s name.
- At 400% zoom, check that tab labels wrap and focus remains visible as panels change.
- Check contrast for labels, selected states, and focus indicators in light and dark variations.
- Disable JavaScript and verify every panel remains available in reading order.
- In a browser with findable panel support, search for text in an inactive panel and verify its tab becomes selected. Use Tab to check that only the selected panel is in the tab order.

## Content guidelines

Use concise, distinct labels. Keep all panel content local so keyboard selection updates immediately. Provide a visible heading for the set or a specific \`tabs__label\`.

## Integration

Pass slot variables by name when including this component (\`tabs__panels_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots. Panels leave their contents unformatted. Supply prose as a formatted text field or a Text component. Pass other rendered components directly. Use \`text__spacing: 'none'\` and \`text__width: 'full'\` for nested Text.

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

Tabs inherit the active light or dark variation. The shared Container props set the width, alignment, colorway, and spacing.

Without the skin, structure keeps the wrapping tablist, 48-pixel targets, selected-tab underline, and panel visibility, including the view without JavaScript.

${componentStyling('tabs')}

## Changes from 1.x

Pass \`tabs__items\` in place of \`tabs\`. Each item's \`tab__label\`, \`tab__content\`, and optional \`tab__icon\` become \`label\`, \`content\`, and \`icon\`. Supply stable IDs and replace the former \`tab__content\` slot with \`tabs__panels_content\`.
`,
  },
};
