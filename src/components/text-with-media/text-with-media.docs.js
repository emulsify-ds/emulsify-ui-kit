/**
 * @file Documents Text with Media in Storybook.
 */

export default {
  description: {
    component: `
## Overview

Text with Media pairs a heading and formatted copy with a related image inside a section.

Use Media Box when a heading and introduction should sit above an image, video, or composed media.
Use Callout when supporting copy leads to one or two prominent CTA links in a dedicated section.

## Anatomy & composition

The copy can include an overline and up to two actions. Supply image props for the built-in Image component or fill the \`text_with_media__media_content\` slot with composed media. Image captions and credits render in a figure.

## Variants

Set \`text_with_media__media_alignment\` to \`left\` or \`right\`. At the medium container breakpoint, \`text_with_media__focus\` assigns equal columns or gives the image or text more width. Below that breakpoint, the copy stacks above the media.

## Accessibility

Choose the heading level from the page outline. Provide descriptive alternative text for an informative image. Set \`text_with_media__image__decorative\` only for an image whose removal leaves the meaning unchanged. The copy comes first in reading and focus order for either alignment. Keep any controls in composed media operable by keyboard.

The source preserves the reading order regardless of the visual placement. Text and native links render without JavaScript. Add any meaningful media alternatives in the component or the supplied media slot.

### Testing checklist

- Use the keyboard to tab through copy links and any media controls for each alignment and verify focus order.
- With a screen reader, check the heading, body order, and media text alternatives.
- At 400% zoom, make sure text and media stack in a readable order without horizontal scrolling.
- Check contrast for text, links, and focus indicators against the enclosing surface in light and dark themes.

## Content guidelines

Use a concise heading, a short block of formatted copy, and media that supports the topic. Give each action a distinct label that describes its destination.

## Integration

Pass slot variables by name when including this component (\`text_with_media__media_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots.

### Drupal

In a Drupal template, pass the CMS attributes as \`text_with_media__attributes: attributes.toArray()\` and isolate the component's context.

Include \`'emulsify-ui-kit:text-with-media'\` and pass the heading and processed text field. Use the shared container props for width, theme, vertical spacing, and a section anchor. Pass action items as objects with \`content\`, \`url\`, and optional \`icon\` and \`icon_position\` keys.

### WordPress

Map a block's heading, processed copy, and attachment metadata. Use the media slot for custom markup.

\`\`\`twig
{{ include('emulsify-ui-kit:text-with-media', {
  text_with_media__heading: block_title,
  text_with_media__text: block_copy,
  text_with_media__image__src: image_url,
  text_with_media__image__alt: image_alt,
}, with_context: false) }}
\`\`\`

## Theming

The shared container applies the theme and inherited color roles. Set \`--grid-spacing\` to customize the space between the columns.

## Changes from 1.x

Use \`text_with_media__media_alignment\` for the old position prop and \`text_with_media__media_content\` for the old image slot. Pass multiple actions through \`text_with_media__ctas\`. Captions and credits use the image props and appear when supplied. Provide a source and alternative text or fill the media slot to render media.
`,
  },
};
