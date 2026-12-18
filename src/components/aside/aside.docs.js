/**
 * @file Documents Aside in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Use an Aside for supporting information such as admission details, office hours, or contact options.

Use Detail List when facts belong in a main content section as a description list with one or more values per label.
Use Resource List when each entry links to a resource and can display a date or file details.

### When to use

- Place supporting facts, such as admission fees or opening hours, near the main content they relate to.
- Group practical contact details with a link to the next step, such as getting directions.
- Place a small set of related facts in a labelled complementary landmark when it helps readers find them.

### When not to use

- Use Detail List when the facts belong in the main content.
- Use Resource List when each entry is a link to a resource with optional dates or file details.
- Use Callout when the main purpose is to highlight an action.

### Choose between Aside and Callout

| Need | Component |
| --- | --- |
| Group supporting facts as labelled values beside the main content. | Aside |
| Give readers one or two prominent actions in their own section. | [Callout](./?path=/docs/components-callout--docs) |

Keep key points in the main content. In [News Post](./?path=/story/examples-news-post--news-post), a Container with a background holds a level-three Heading followed by a List. The Container renders a section labelled by the Heading through \`aria-labelledby\`.

## Anatomy & composition

The panel presents labels and values in a compact description list. Pass multiple values for a single label when each value belongs on its own line. The \`aside__list_content\` slot replaces the list while preserving the actions around it.

Markup supplied through \`aside__list_content\` keeps its own formatting.

## Variants

Use \`aside__ctas_placement\` to place up to two actions at the bottom, at the top, or on either side of the list. A single action in the split variant appears above the list.

## Accessibility

Use the default \`aside\` for complementary content at the page level. Set \`aside__label\` to describe the panel and give each complementary landmark a distinct name when the page has more than one. An existing \`aria-labelledby\` can point to a visible heading. An otherwise unnamed landmark uses “Related information.” Use the \`div\` variant within an existing landmark when another complementary landmark would add noise.

Read the facts as an HTML description list. Links and CTAs follow document order and work without JavaScript. When supplying a custom list slot, preserve its reading order between the CTA groups.

### Testing checklist

- Use the keyboard to tab through links and actions in each placement variant. Check that focus follows the displayed order.
- With a screen reader, check the landmark name and that each term is associated with its values.
- At 400% zoom, confirm long labels and values wrap within a narrow sidebar.
- Check contrast for text, links, and focus indicators against the panel background in light and dark variations.

## Content guidelines

Write short labels and descriptive link text. Reserve the primary action for the most useful next step.

## Integration

Pass slot variables by name when including this component (\`aside__list_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots.

### Drupal

Include \`'emulsify-ui-kit:aside'\` with an isolated context and pass caller attributes as \`aside__attributes: attributes.toArray()\`. Pass values as text, numbers, or objects with \`content\` and an optional \`url\`. Supply up to two \`aside__ctas\` entries with \`content\`, \`url\`, and optional \`icon\` and \`icon_position\`. Render the Drupal content before passing it to the list slot.

\`\`\`twig
{{ include('emulsify-ui-kit:aside', {
  aside__attributes: attributes.toArray(),
  aside__label: 'Related information'|t,
  aside__items: [{ label: 'Location'|t, values: [venue] }],
}, with_context: false) }}
\`\`\`

### WordPress

Map a custom fields group to plain items with a label and a list of values. Use rendered markup for the list slot when the layout is custom.

\`\`\`twig
{{ include('emulsify-ui-kit:aside', {
  aside__label: __('Related information', 'textdomain'),
  aside__items: [{ label: __('Location', 'textdomain'), values: [venue] }],
  aside__ctas: [{ content: __('Get directions', 'textdomain'), url: directions_url }],
}, with_context: false) }}
\`\`\`

## Theming

The panel paints the current raised surface role from the enclosing colorway. Set \`--aside-background\`, \`--aside-border-color\`, \`--aside-border-radius\`, \`--aside-gap\`, or \`--aside-padding\` to adjust the panel.

Structure keeps the compact detail list aligned and wraps the actions while retaining their keyboard focus indicators.

${componentStyling('aside')}

## Changes from 1.x

Aside is new in 2.0.
`,
  },
};
