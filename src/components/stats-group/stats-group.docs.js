/**
 * @file Documents Stats Group in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Use Stats Group to present a small set of related measurements.

Use Table when readers compare data across rows and columns with headers.
Use Detail List when facts belong in a main content section as a description list with one or more values per label.

### When to use

- Highlight a small set of related figures, such as attendance, locations, and hours served.
- Put key measurements next to their labels in a grid that adapts to the available space.

### When not to use

- Use Table to compare values across periods, locations, or other shared columns.
- Use Detail List for a mix of descriptive facts, such as capacity, address, and opening hours.

## Anatomy & composition

The section has an optional heading and introduction. Each grid item is a description list with the label as its term, the metric as its first value, and an optional trend as its second value.

Rendered introductions and statistic groups in \`stats_group__content\` and \`stats_group__items_content\` keep their own formatting.

| Markup input | Handling |
| --- | --- |
| \`stats_group__content\` | Markup, not formatted. Pass a render array or sanitized markup marked safe; plain strings are escaped. |

## Variants

Choose up to six columns depending on the number of items. The grid reduces the number of columns when space is limited.

Use \`stats_group__numerals: 'rolling'\` to draw attention to a few headline figures on first view. Keep the default \`static\` for figures that update often or that readers need to compare quickly. Digits roll from zero. Signs, punctuation, currency and units stay in place.

In Controls, set **Stats Group Numerals** to **Rolling**. Turn on **Stats Group Formatted Metrics** to try money, a count with a separator and a negative percentage. Turn on **Animate Numbers** to slide each tile in as its digits roll.

An item’s \`trend.direction\` selects an up, down, or flat arrow. Its required \`text\` explains the comparison. Its optional \`status\` chooses success, error, or neutral coloring. Neutral is the default.

Set \`stats_group__gradient\` to \`option-1\`, \`option-2\` or \`option-3\` to paint a gradient behind the introduction and all tiles in the dark variation. The default \`none\` respects \`stats_group__show_background\`. [Compare the gradients](./?path=/story/layout-container--gradients).

## Accessibility

Labels and values follow the same order on screen and in the document. Set the section heading level to match the page outline. Optional entrance motion respects reduced-motion preferences.

Use a concise text label that conveys the meaning and units of each value. The stats render as a native description list and remain readable without JavaScript. Static stats add no keyboard stops.

The trend text follows the metric in reading order. It communicates the whole change, so the arrow is decorative. The direction and wording still distinguish trends in forced colors.

The final value stays available to screen readers throughout the roll. Only the decorative copy is hidden from assistive technology. Structure only, the WordPress editor and pages without JavaScript show the final values without rolling. With reduced motion, digits stay fixed and **Animate Numbers** fades the tiles in together.

### Testing checklist

- Use the keyboard to tab through any links or controls in the enclosing section and check that static stats stay outside the tab order.
- With a screen reader, verify the group heading, terms, and values, including units.
- Verify that each trend is read after its metric and includes the comparison period.
- At 400% zoom, confirm large values and long labels wrap without obscuring adjacent content.
- Check value and label contrast against the section background in light and dark variations.
- Verify the values are visible with JavaScript disabled and with reduced motion enabled.
- Scroll the group into view twice. Check that the digits roll only on the first visit and each value is read once with its units.

## Content guidelines

Use concise labels that tell readers what is measured. Include units and provide dates or context in the introduction when they affect interpretation.

State what changed and which period it is compared with, such as “Wait time down 4 minutes from 2025”. Choose the status from the meaning of the comparison. A falling wait time can be a success.

## Integration

Pass slot variables by name when including this component (\`stats_group__items_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots.

### Drupal

In a Drupal template, pass the CMS attributes as \`stats_group__attributes: attributes.toArray()\` and isolate the component's context.

Supply \`stats_group__items\` as objects with \`metric\`, \`description\`, and optionally \`trend\`. Resolve comparisons and translate their text in preprocess. Use the \`stats_group__items_content\` slot for complete custom statistic items, preserving the label and value relationship.

\`\`\`twig
{{ include('emulsify-ui-kit:stats-group', {
  stats_group__attributes: attributes.toArray(),
  stats_group__content: content.field_stats_group_intro,
  stats_group__heading: 'Program in numbers'|t,
  stats_group__items: stats_items,
}, with_context: false) }}
\`\`\`

### WordPress

Sanitize the introduction in PHP with \`$context['intro_html'] = wp_kses_post((string) $intro);\`, then capture the result for \`stats_group__content\`.

Map the metric, description, and optional trend from a repeater field or pass rendered list items in the items slot.

\`\`\`twig
{% set introduction %}{{ intro_html|raw }}{% endset %}
{{ include('emulsify-ui-kit:stats-group', {
  stats_group__heading: __('Program in numbers', 'textdomain'),
  stats_group__content: introduction,
  stats_group__items: [{
    metric: '25',
    description: __('Workshops', 'textdomain'),
    trend: { direction: 'up', text: __('Up 5 from 2025', 'textdomain'), status: 'success' },
  }],
}, with_context: false) }}
\`\`\`

## Theming

Set \`--stats-group-duration\` to change the slide duration. It defaults to the skin’s entrance duration (560 ms in Air and 333 ms in Classic). The reduced-motion fade uses the feedback duration.

The section accepts the shared Container props. Each item paints the current raised surface role. Set \`--stats-group-accent\` for the straight line across the top. Air rounds only the bottom corners. Customize the fill, metric color and spacing with \`--stats-group-background\`, \`--stats-group-metric\`, and \`--stats-group-padding\`.

Structure keeps the description and metric paired and the trend icon beside its text.

Air and Classic enable rolling through the shared \`stats-group-motion.motion\` mixin. Include it in a project’s Stats Group skin to support rolling. Skins without that setting stay static. The behavior starts when 40% of the section is visible. It staggers metrics by 40 ms and caps each roll at 800 ms.

${componentStyling('stats-group')}

## Changes from 1.x

Use \`stats_group__width\` and \`stats_group__animate\` for width and motion. Metrics now use description-list values. The heading level applies to the group heading.
`,
  },
};
