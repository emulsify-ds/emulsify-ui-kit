export default {
  description: {
    component: `
## Overview

Use an Aside for supporting information such as admission details, office hours, or contact options.

## Anatomy & composition

The panel presents labels and values in a compact description list. Pass multiple values for a single label when each value belongs on its own line. The \`aside__list_content\` slot replaces the list while preserving the actions around it.

## Variants

Use \`aside__ctas_placement\` to place up to two actions at the bottom, at the top, or on either side of the list. A single action in the split variant appears above the list.

## Accessibility

Use the default \`aside\` for complementary content at the page level. Set \`aside__label\` to describe the panel and give each complementary landmark a distinct name when the page has more than one. An existing \`aria-labelledby\` can point to a visible heading. An otherwise unnamed landmark uses “Related information.” Use the \`div\` variant within an existing landmark when another complementary landmark would add noise.

Read the facts as an HTML description list. Links and CTAs follow document order and work without JavaScript. When supplying a custom list slot, preserve its reading order between the CTA groups.

### Testing checklist

- Use the keyboard to tab through links and actions in each placement variant. Check that focus follows the displayed order.
- With a screen reader, check the landmark name and that each term is associated with its values.
- At 400% zoom, confirm long labels and values wrap within a narrow sidebar.
- Check contrast for text, links, and focus indicators against the panel background in light and dark themes.

## Content guidelines

Write short labels and descriptive link text. Reserve the primary action for the most useful next step.

## Drupal usage

Include \`@components/aside/aside.twig\` with an isolated context and pass caller attributes as \`aside__attributes: attributes.toArray()\`. Pass values as text, numbers, or objects with \`content\` and an optional \`url\`. Supply up to two \`aside__ctas\` entries with \`content\`, \`url\`, and optional \`icon\` and \`icon_position\`. A Drupal render array can supply the list slot.

## Theming

The panel inherits the enclosing container's color roles. Set \`--aside-background\`, \`--aside-border-color\`, \`--aside-gap\`, or \`--aside-padding\` to adjust the panel.

## Changes from 1.x

Aside is new in 2.0.
`,
  },
};
