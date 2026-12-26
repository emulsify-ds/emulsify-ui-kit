/**
 * @file Documents Callout in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Use a Callout to highlight a useful next step in a page.

Use Announcement for time-sensitive editorial notices and Status for messages from the CMS or another platform.

Use Text with Media when copy should sit alongside or wrap around a related image or video on wider containers.
Use Media Box when a heading and introduction should sit above an image, video, or composed media.

### When to use

- Give a next step, such as booking a visit, its own section.
- Use a heading and a short explanation to help readers decide whether to act.
- Offer a secondary link when it gives readers a distinct option, such as checking eligibility before applying.

### When not to use

- Use a plain link for a reference within a sentence.
- Use Announcement for a published notice about a temporary change, such as disrupted service.
- Use Status for platform feedback after someone takes an action.
- Use Aside for supporting facts.

### Choose between Announcement, Status and Callout

| Need | Component |
| --- | --- |
| Publish a time-sensitive editorial notice for a page or section. | [Announcement](./?path=/docs/components-announcement--docs) |
| Publish a notice across the site. | [Announcement](./?path=/docs/components-announcement--docs) before the Header. Use Emergency for immediate action or safety information. |
| Report the outcome of an operation, such as saving a preference. | [Status](./?path=/docs/components-status--docs) |
| Give readers one or two prominent actions in their own section. | Callout |

### Choose between Aside and Callout

| Need | Component |
| --- | --- |
| Group supporting facts as labelled values beside the main content. | [Aside](./?path=/docs/components-aside--docs) |
| Give readers one or two prominent actions in their own section. | Callout |

Keep key points in the main content. In [News Post](./?path=/story/examples-news-post--news-post), a Container with a background holds a level-three Heading followed by a List. The Container renders a section labelled by the Heading through \`aria-labelledby\`.

## Anatomy & composition

The section places an optional overline, heading, and supporting text before up to two CTAs.

Pass the rendered supporting copy through \`callout__text\`. The copy keeps its own formatting.

| Markup input | Handling |
| --- | --- |
| \`callout__text\` | Markup, not formatted. Pass a render array or sanitized markup marked safe; plain strings are escaped. |

## Variants

With two actions, the first is primary and the second is secondary. The section stacks on narrow layouts and places copy and actions next to each other when space allows.

Choose \`option-1\`, \`option-2\` or \`option-3\` for \`callout__gradient\` to paint a gradient behind the panel. The section uses the dark variation. The default \`none\` respects \`callout__show_background\`. [Compare the gradients](./?path=/story/layout-container--gradients).

## Accessibility

Choose a heading level that fits the page outline. Each action uses a native link, follows the source order, and inherits the CTA focus and target styles.

The rendered heading and links are available without JavaScript. Use meaningful CTA labels and keep essential information in text. Give a named section a unique ID and a heading that identifies its purpose.

### Testing checklist

- Use the keyboard to tab through both actions and follow each link with Enter. Check their order against the callout copy.
- With a screen reader, check the heading and action names, including any repeated actions elsewhere on the page.
- At 400% zoom, check that the heading, text, and actions wrap within the container.
- Check text and focus contrast against each callout background in light and dark variations.

## Content guidelines

Use a short heading and descriptive action labels. Give the two actions distinct destinations.

## Integration

### Drupal

In a Drupal template, pass the CMS attributes as \`callout__attributes: attributes.toArray()\` and isolate the component's context.

Render \`callout\` with the consuming theme's SDC prefix. Supply \`callout__ctas\` as a list of items with \`content\` and \`url\`. Set \`callout__id\` to add a section anchor.

\`\`\`twig
{{ include('emulsify-ui-kit:callout', {
  callout__attributes: attributes.toArray(),
  callout__text: content.field_callout_intro,
  callout__heading: invitation_title,
  callout__ctas: [{ content: 'Register'|t, url: registration_url }],
}, with_context: false) }}
\`\`\`

### WordPress

Sanitize the introduction in PHP with \`$context['intro_html'] = wp_kses_post((string) $intro);\`, then capture the result for \`callout__text\`.

Map an editor's heading, copy, and CTA destination. The section's attributes apply to its Container.

\`\`\`twig
{% set introduction %}{{ intro_html|raw }}{% endset %}
{{ include('emulsify-ui-kit:callout', {
  callout__heading: invitation_title,
  callout__text: introduction,
  callout__ctas: [{ content: __('Register', 'textdomain'), url: registration_url }],
}, with_context: false) }}
\`\`\`

## Theming

Inherit the surrounding colorway or set \`callout__colorway\` and \`callout__colorway__variation\`. The panel paints the current raised surface role. Use the local \`--callout-background\` and \`--callout-radius\` properties to customize it.

Use \`--callout-gap\` and \`--callout-padding\` to tune the panel spacing.

Structure preserves the responsive layout, text wrapping, and separation between action targets.

${componentStyling('callout')}

## Changes from 1.x

Callout replaces Call to Action. Use the \`callout__\` prop prefix and the shared CTA and container props.
`,
  },
};
