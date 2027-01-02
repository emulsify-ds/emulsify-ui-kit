/**
 * @file Documents Process List in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Process List presents a sequence of steps or milestones. Each step can have its own heading and supporting text.

### When to use

- Explain how to complete a task, such as applying for a permit.
- Show dated stages of a project or key milestones in a timeline.

### When not to use

- Use List for short items that fit on one line or a brief paragraph.
- Use Detail List for label and value pairs, such as opening hours or contact details.
- Use Accordion when readers need to open related sections independently.

### Choose between Process List, List, Detail List and Accordion

| Need | Component |
| --- | --- |
| Explain a sequence with step headings or dates. | Process List |
| Group short items in an ordered or unordered list. | [List](./?path=/docs/components-typography-list--docs) |
| Pair terms with their values, in any order. | [Detail List](./?path=/docs/components-detail-list--docs) |
| Let readers expand related sections with their own headings. | [Accordion](./?path=/docs/components-accordion--docs) |

## Anatomy & composition

The Container sets the section width, spacing, and colorway. The optional section heading and introduction precede an ordered list. Supply steps through \`process_list__items\` as maps with \`heading\`, \`content\`, \`date\`, and \`datetime\`. The introduction in \`process_list__text\` and each item's \`content\` accept trusted rich text, formatted like Text.

Pass complete list items through \`process_list__items_content\` to replace the generated steps. Supply direct \`li\` children and their headings. Rendered slot content keeps its own formatting.

| Markup input | Handling |
| --- | --- |
| \`process_list__text\`, \`process_list__items[].content\` | Rich text, formatted like Text. Pass a render array or sanitized markup marked safe; plain strings are escaped. |

## Variants

- **Numbered** pairs consecutive numbers with step headings and puts the supporting text on cards. Set \`process_list__start\` when the sequence starts at a number other than 1.
- **Timeline** uses dots and places each date before the step heading. Pass a localized \`date\` label and an HTML-compatible \`datetime\` such as \`2027-04-15\`. Supply the items in the order readers should encounter them.

### Choose a layout

Keep \`process_list__layout\` at \`vertical\` for detailed instructions. On a vertical timeline the date sits above the heading. From 48rem of available width the date has its own lane and stays in view as its entry scrolls by. Set \`process_list__alternate\` to \`true\` to place entries on alternating sides of the center line from 64rem. The dates and headings stay in source order.

Choose \`horizontal\` for a short sequence. Each column needs 13rem, with 1rem between columns. Two, three, four, five and six items need 27, 41, 55, 69 and 83rem respectively. The list stacks in a narrower container, in print, without subgrid support or with more than six items. A stacked timeline honors \`process_list__alternate\` when space allows.

In Controls, choose **Numbered** or **Timeline**, then try **Vertical** and **Horizontal**. For an alternating timeline, choose **Wide** and turn on **Alternate Timeline Entries**. Set **Process List Count** to 2 and then 8 to compare a short row with the vertical fallback. To fit six columns, use **Full** in a wide viewport.

## Accessibility

The browser exposes an ordered list with its item count. Each numbered step includes its ordinal for screen readers. The visible markers are decorative. Each step heading appears in the page outline. Set \`process_list__heading_level\` to fit the section into the page, then use \`process_list__item__heading_level\` if the steps need a different level from the default. Step headings default to one level below the section heading, up to level 6, or level 2 when the section has no heading.

### Testing checklist

- With a screen reader, check that the ordered list and its length are announced and that the steps appear in the heading outline without duplicate spoken numbers.
- With a non-default start, check the first visible number and the sequence that follows.
- In Timeline, check that each date precedes its step heading and matches the machine-readable value.
- Compare reading order in both writing directions, check a narrow Grid column and preview the vertical list in print.
- At 400% zoom and in forced colors, check long headings, wrapped text, marker contrast, and visible keyboard focus on any links.

## Content guidelines

Lead procedural headings with a verb. Keep each step to one action or milestone. Give timeline dates consistent precision and make the reading order clear from the heading and text.

## Integration

Use the installed theme's SDC prefix and isolate the component context. Pass localized date labels and machine-readable values separately. Pass a rendered field or safe processed text for the introduction and each step's content.

### Drupal

Create a step bundle with a plain-text heading, a formatted text field, and a date field for timelines. In preprocess, map the translated steps the reader can access in field order to \`{ heading, content, date, datetime }\`. Pass each step's rendered text field as \`content\`. If preprocess renders the field to markup, preserve its cache metadata and attachments on the containing render array so Drupal can bubble them. Convert the theme's attributes to a plain map. [Paragraphs](https://www.drupal.org/docs/contributed-modules/paragraphs)

\`\`\`twig
{{ include('emulsify-ui-kit:process-list', {
  process_list__attributes: attributes.toArray(),
  process_list__heading: process_heading,
  process_list__text: content.field_process_intro,
  process_list__items: process_steps,
  process_list__style: process_style,
  process_list__layout: process_layout,
  process_list__alternate: process_alternate,
}, with_context: false) }}
\`\`\`

### WordPress

Use an ACF Repeater for the ordered steps. In the theme, map a text subfield and a WYSIWYG subfield to the step data before passing it to Twig. For timelines, also map a localized date label and an ISO date from the date field. [ACF Repeater](https://www.advancedcustomfields.com/resources/repeater/)

\`\`\`php
$context['process_intro_html'] = wp_kses_post((string) get_field('process_intro'));
$context['process_steps'] = [];
foreach (get_field('process_steps') ?: [] as $row) {
  $context['process_steps'][] = [
    'heading' => (string) ($row['heading'] ?? ''),
    'content' => wp_kses_post($row['description'] ?? ''),
  ];
}
\`\`\`

\`\`\`twig
{% set process_intro %}{{ process_intro_html|raw }}{% endset %}
{% set steps = [] %}
{% for step in process_steps %}
  {% set step_body %}{{ step.content|raw }}{% endset %}
  {% set steps = steps|merge([step|merge({ content: step_body })]) %}
{% endfor %}
{{ include('emulsify-ui-kit:process-list', {
  process_list__heading: __('How to apply', 'my-theme'),
  process_list__text: process_intro,
  process_list__items: steps,
}, with_context: false) }}
\`\`\`

## Theming

Process List uses the shared Container props and the active colorway’s roles. Air uses flat tinted squares for numbers and Classic uses solid circles. Both use 12px dots for timeline dates. Override \`--process-list-color-marker\` for the numeral or dot and \`--process-list-border-inline-start-color\` for the connector. Rich text in the introduction and generated steps uses the same prose formatting as Text.

Generated items rise on first render, 60ms apart. The sixth and later items start together at 300ms. With reduced motion all items fade in together.

Structure only keeps the lanes, numbers, dates and layouts. It adds no cards, color or motion.

${componentStyling('process-list')}

## Changes from 1.x

New in 2.0.
`,
  },
};
