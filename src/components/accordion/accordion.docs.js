/**
 * @file Documents Accordion in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Use Accordion when readers can expand related sections independently and each needs a heading in the page outline, such as questions and answers. The introductory heading and text are optional.

Use Disclosure for one or a few short sections without their own headings.
Use Tabs when a tablist should select one panel at a time within the same content region.
Use Offcanvas when a button should open a named dialog as a pane or modal.

### When to use

- Group related questions and answers under headings readers can scan.
- Let readers open several sections at once, such as borrowing and renewal instructions.
- Offer Expand all and Collapse all when readers may need to read a longer set together.

### When not to use

- Show essential instructions in Text so readers can see them immediately.
- Use Process List for a sequence of steps or dated milestones that should stay visible.
- Use Disclosures for a few short sections without their own headings.
- Use Tabs when readers should switch between one panel at a time.
- Use Offcanvas when a button needs to open a named dialog.

### Choose between Disclosure, Accordion, Tabs and Offcanvas

| Need | Component |
| --- | --- |
| Expand one or a few short sections without their own headings, using native controls that work without JavaScript. | [Disclosure](./?path=/docs/components-disclosure--docs). A shared name lets one open at a time in supporting browsers. |
| Expand related sections that each need a heading in the page outline. | Accordion. Offer Expand all when readers need it. |
| Show one related panel at a time while keeping every label visible. | [Tabs](./?path=/docs/components-tabs--docs) |
| Open supporting content in a named pane or modal dialog. | [Offcanvas](./?path=/docs/components-offcanvas--docs) |

### Choose between Process List, List and Accordion

| Need | Component |
| --- | --- |
| Explain a sequence with step headings or dates. | [Process List](./?path=/docs/components-process-list--docs) |
| Group short items in an ordered or unordered list. | [List](./?path=/docs/components-typography-list--docs) |
| Let readers expand related sections with their own headings. | Accordion |

## Anatomy & composition

The Container supplies the section heading, introduction, width, and colorway. In the Accordion, an optional group of bulk actions sits above the ruled item list. Each item contains a static heading, a heading with its CTA toggle, and a panel. Interactive items render with their toggle headings visible and their panels collapsed. CTA controls each disclosure, and Accordion opens items linked by a URL fragment and keeps the bulk actions in sync.

Use \`accordion__text\` for the introduction, \`accordion__items[].content\` for each panel, or \`accordion__items_content\` for complete composed items. Their markup keeps its own formatting.

| Markup input | Handling |
| --- | --- |
| \`accordion__text\`, \`accordion__items[].content\` | Markup, not formatted. Pass a render array or sanitized markup marked safe; plain strings are escaped. |

## Variants

Set \`accordion__heading_level\` for the optional section heading and \`accordion__item__heading_level\` for the disclosure headings. The section defaults to level 2. Item headings default to one level below it, up to level 6, or to level 2 when there is no section heading. The item headings use the H5 type size at every semantic level.

Set \`accordion__show_controls: true\` to offer Expand all and Collapse all buttons. They render with the toggle headings before the behavior attaches. Supply a name for their group with \`accordion__controls_label\` and use \`accordion__expand_all_label\` and \`accordion__collapse_all_label\` to name the buttons. Storybook exposes the labels when the controls are enabled and lets you preview one to four items.

## Accessibility

Enter and Space toggle the focused disclosure or activate a bulk action. Tab and Shift+Tab follow the document order. Each toggle announces its current \`aria-expanded\` state and references the panel via \`aria-controls\`. Collapsed panels use \`hidden="until-found"\`. In supporting browsers, Find in page and text-fragment links can reveal a match and update the disclosure and bulk controls. Safari added support for findable panels in 26.2. In browsers without support, activate the disclosure or follow a link to the item ID. [Safari 26.2 release notes](https://webkit.org/blog/17640/webkit-features-for-safari-26-2/)

When every disclosure already matches a bulk action, its button uses \`aria-disabled\` and remains focusable. The toggle headings and the configured bulk controls are visible from first paint and become operable when the behaviors attach. Without JavaScript, \`@media (scripting: none)\` hides these controls and shows each panel under its static heading. Accordion opens the item matched by the URL fragment, including any panels that contain it. [WAI-ARIA Accordion pattern](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/)

### Testing checklist

- Use Tab and Shift+Tab to move through the toggles and any links in open panels. Use Enter and Space to open and close panels. Check that each bulk button keeps focus after activation and that repeating an unavailable action leaves the panels unchanged.
- With a screen reader, verify the heading levels, each button's label and expanded state, and the bulk group's accessible name. Check that an unavailable action is announced and that each item has only one exposed heading.
- At 400% zoom, verify long headings wrap and expanded content stays readable.
- Check contrast for text, toggle icons, and visible focus against their backgrounds in light and dark variations.
- Follow an item link and Tab to its toggle. Close and reopen it with the keyboard. Check that the ring clears the first line of the answer at normal and increased contrast.
- Disable JavaScript and verify that the static headings and all panels are readable. Re-enable it and open a deep link to a nested panel.
- In a browser with findable panel support, search for text in a collapsed panel and verify that the panel and its disclosure state update together.

## Content guidelines

Write a concise question or topic for each item heading. Add an introduction when readers need context for the whole group. Choose semantic heading levels that fit the page outline.

## Integration

Pass a page-unique \`accordion__id\` and supply \`id\`, \`heading\`, and \`content\` for each item. Use identifiers with letters and digits separated by single hyphens or underscores. The panel leaves its contents unformatted. Supply prose as a formatted text field or a Text component. Pass other rendered components directly. Use \`text__spacing: 'none'\` and \`text__width: 'full'\` for nested Text.

To compose the items, pass rendered content in \`accordion__items_content\`. The slot can include \`@components/accordion/_accordion-item.twig\` with the accordion ID, a distinct item ID, and the intended level. Supply structured panel markup through that partial's \`accordion__item__body_content\` slot. Drupal themes with \`enforce_prop_schemas: true\` can use these slots.

**Link to an item**

Open one item with a click, Enter or Space and copy the URL. Its fragment is \`#accordion-{accordion__id}--{item.id}\`, for example \`#accordion-library-services--meeting-rooms\`. Following a link to the item or an ID inside it opens the enclosing panels from the outside in and scrolls to the item's heading without moving focus.

The last tab or individual item you open replaces the fragment in the current history entry. Closing the named item clears its fragment and keeps the path and query. Closing another item, Expand all, Collapse all and Find in page leave the URL alone.

In Storybook, open the canvas in a new tab and copy the iframe URL. The manager address stays the same. For sticky site headers and Drupal toolbars, set \`scroll-padding-block-start\` on the scroll container to their combined height.

In Drupal, use stable IDs from the parent and child entities. Include a placement identifier for repeated instances so links survive edits and reordering.

### Drupal

Build \`faq_items\` with the rendered field or safe processed text for each panel’s \`content\` key. Pass the rendered introduction field separately.

In a Drupal template, pass the CMS attributes as \`accordion__attributes: attributes.toArray()\` and isolate the component's context. Translate any supplied control labels in the integration.

\`\`\`twig
{{ include('emulsify-ui-kit:accordion', {
  accordion__attributes: attributes.toArray(),
  accordion__id: 'event-faq',
  accordion__heading: 'Event questions'|t,
  accordion__text: content.field_panels_intro,
  accordion__items: faq_items,
  accordion__show_controls: true,
  accordion__controls_label: 'Event questions controls'|t,
  accordion__expand_all_label: 'Expand all'|t,
  accordion__collapse_all_label: 'Collapse all'|t,
}, with_context: false) }}
\`\`\`

For a parent Accordion paragraph, configure \`field_items\` to render Accordion Item paragraphs. Each item has a required, publicly readable plain-text \`field_label\` and a formatted \`field_body\`. Render each child directly in the slot. This example uses the parent’s ID once per page.

\`paragraph--accordion.html.twig\`

\`\`\`twig
{{ { '#cache': content.field_items['#cache']|default({}) } }}
{% set set_id = 'faq-' ~ paragraph.id() %}
{% set items %}
  {% for child in content.field_items %}
    {% if child['#paragraph'] is defined %}
      {{ child|merge({ '#accordion_id': set_id }) }}
    {% endif %}
  {% endfor %}
{% endset %}
{{ include('emulsify-ui-kit:accordion', {
  accordion__id: set_id,
  accordion__attributes: attributes.toArray(),
  accordion__items_content: items,
}, with_context: false) }}
\`\`\`

\`paragraph--accordion-item.html.twig\`

\`\`\`twig
{% embed '@components/accordion/_accordion-item.twig' with {
  accordion__id: elements['#accordion_id'],
  accordion__item__id: 'item-' ~ paragraph.id(),
  accordion__item__heading: paragraph.field_label.value,
  accordion__item__heading_level: 2,
  body: content.field_body,
} only %}
  {% block accordion__item__body_content %}{{ body }}{% endblock %}
{% endembed %}
\`\`\`

### WordPress

In PHP, sanitize the introduction and each panel’s \`content\` with \`wp_kses_post()\`. Pass the results as \`intro_html\` and as the panel content in the item list, then capture each value in Twig.

Map editor fields to a list of stable IDs, headings, and rendered panel content. [Load component behaviors in WordPress](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal)

\`\`\`twig
{% set panels = [] %}
{% for item in faq_items %}
  {% set panel %}{{ item.content|raw }}{% endset %}
  {% set panels = panels|merge([item|merge({ content: panel })]) %}
{% endfor %}
{% set intro %}{{ intro_html|raw }}{% endset %}
{{ include('emulsify-ui-kit:accordion', {
  accordion__id: 'event-faq',
  accordion__heading: __('Event questions', 'textdomain'),
  accordion__text: intro,
  accordion__items: panels,
  accordion__show_controls: true,
  accordion__controls_label: __('Event questions controls', 'textdomain'),
  accordion__expand_all_label: __('Expand all', 'textdomain'),
  accordion__collapse_all_label: __('Collapse all', 'textdomain'),
}, with_context: false) }}
\`\`\`

## Theming

Use the shared Container props to set width, spacing, and colorway. Accordion defaults to \`content\` width and \`two\` spacing. Override \`--accordion-rule-color\` on the Accordion or an ancestor to customize the rules above and between items. It defaults to the primary color mixed with transparency. Set \`--accordion-padding-block\` to change heading padding or \`--accordion-gap\` to adjust the space between the toggle label and icon.

Structure keeps the expandable panels, toggle layout and keyboard access, and the readable fallback without JavaScript.

Each answer leaves room for the toggle's focus ring even before the toggle receives focus. The minimum gap is the ring width (at least 2px) plus its offset. With the default offset, that gives 4px, or 5px in Air and Classic when the reader prefers more contrast. A larger top margin on the first paragraph or list already provides that space.

**Motion**

In Air and Classic, panels grow and fold over the structural duration. The icon turns at the spatial speed. Toggle again to reverse from the current height. Expand all and Collapse all move the affected panels together.

With reduced motion, the content fades without a fold or icon turn. Browsers that support discrete transitions but cannot interpolate the panel height also use a fade. Links and browser search reveal the full panel immediately. Structure only and browsers without discrete transitions switch panels immediately.

Target \`.accordion__items\` for the item group, \`.accordion__item__heading\` for both heading states, and \`.accordion__item__heading--static\` for the heading shown without JavaScript. Disclosure buttons use \`.accordion__item__cta\`. Use \`.accordion__item__panel\` for the collapsible panel, \`.accordion__item__panel__inner\` for its layout wrapper, and \`.accordion__item__panel__text\` for the content wrapper. Bulk buttons use \`.accordion__controls__cta\`.

${componentStyling('accordion')}

## Changes from 1.x

Use \`heading\` and \`content\` in each item in place of \`accordion__item__heading\` and \`accordion__item__content\`. Rename the \`accordion__items\` slot to \`accordion__items_content\` and use \`accordion__item__body_content\` to override the item partial's body. Use stable, caller-supplied IDs for item links. Set \`accordion__show_controls: true\` explicitly for bulk controls. To retain the narrower width and single spacing used before this redesign, pass \`accordion__width: 'narrow'\` and \`accordion__spacing: 'one'\`. [Accordion migration guide](https://github.com/emulsify-ds/emulsify-ui-kit/blob/main/docs/migration-2.0.md#accordion)
`,
  },
};
