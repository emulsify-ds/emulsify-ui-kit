/**
 * @file Documents Text with Media in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Use Text with Media for a section where an image or video belongs alongside formatted copy. Choose Side by Side for distinct columns, Text Wrap for copy that flows around media, or Spotlight for an overlapping copy panel.

Use Media Box when a heading and introduction should sit above an image, video, or composed media.
Use Callout when supporting copy leads to one or two prominent CTA links in a dedicated section.
Use Hero to introduce the page with its primary heading and optional media.

### When to use

- Pair formatted copy with a related image or video in the same section.
- Use Text Wrap when several paragraphs can flow beside and below the media.
- Use Spotlight for a short copy panel beside a prominent image or video.

### When not to use

- Use Media Box when the full introduction should sit above the media.
- Use Teaser for a short preview that leads to another page.
- Use Callout when the section's purpose is to give readers one or two actions.

### Choose between Teaser, Media Box and Text with Media

| Need | Component |
| --- | --- |
| Preview a destination with a heading and short summary. | [Teaser](./?path=/docs/components-teaser--docs) |
| Present media below an introduction in its own section. | [Media Box](./?path=/docs/components-media-box--docs) |
| Place formatted copy beside or around an image or video. | Text with Media |

## Anatomy & composition

The header contains the optional overline and heading. The media follows, and the body contains the formatted copy and up to two actions. This source order is the same for every display. Select Image or Video with \`text_with_media__media_type\`, or pass composed media through \`text_with_media__media_content\` to replace the built-in media. Captions and credits render with their media in a figure.

Pass rendered copy through \`text_with_media__text\`. Markup in the copy, heading prop, and composed media slot keeps its own formatting.

| Markup input | Handling |
| --- | --- |
| \`text_with_media__heading\`, \`text_with_media__text\` | Markup, not formatted. Pass a render array or sanitized markup marked safe; plain strings are escaped. |

## Variants

Choose a display with \`text_with_media__display\`.

- **Side by Side** centers the header and body beside the media at the medium container breakpoint. This is the default.
- **Text Wrap** floats the media ahead of the body so paragraphs flow alongside and beneath it.
- **Spotlight** gives the media a wider column and frames the copy in a panel with an overlapping edge.

Set \`text_with_media__media_alignment\` to \`left\` or \`right\` and use \`text_with_media__focus\` to adjust the width balance with \`equal\`, \`media\`, or \`text\`. These choices take effect at the medium container breakpoint. Below it, the header, full-width media, and body stack in order. The media type defaults to \`image\`. With \`video\`, pass native sources and tracks or an embed URL and player title.

Set \`text_with_media__gradient\` to \`option-1\`, \`option-2\` or \`option-3\` to paint a gradient behind the text and media in the dark variation. The default \`none\` respects \`text_with_media__show_background\`. [Compare the gradients](./?path=/story/layout-container--gradients).

## Accessibility

Choose the heading level from the page outline. The heading comes first in every display, followed by the media and body. Provide descriptive alternative text for an informative image. Set \`text_with_media__image.decorative\` only for an image whose removal leaves the meaning unchanged.

Give every native or embedded player a descriptive title. Supply WebVTT caption tracks for native video and choose an embedded player with accessible captions and keyboard controls. Spotlight keeps captions, credits, and player controls visible. Text Wrap stacks the media at full width as zoom reduces the available space. Keep any controls in composed media operable by keyboard.

### Testing checklist

- Switch among all three displays and both media alignments. With a screen reader, check that the heading precedes the media and body.
- Tab through native and embedded players and the action links. Check the video name, keyboard playback, caption track, and visible focus.
- Check that Spotlight leaves captions, credits, and controls clear at every size.
- At 400% zoom, verify that the displays stack in a readable order without horizontal scrolling. Check that Text Wrap gives the media the full width.
- Check text, link, and focus contrast in both variations, including text against the Spotlight panel.

## Content guidelines

Use a concise heading and media that supports the topic. Give Text Wrap enough copy to flow past the media, and keep Spotlight copy short enough to scan in a panel. Add any needed caption and credit. Give each action a distinct label that describes its destination.

## Integration

Include \`'emulsify-ui-kit:text-with-media'\` with an isolated context. The Emulsify CLI rewrites the component ID prefix to the receiving project's machine name. Pass \`text_with_media__media_content\` by name to supply complete media markup. Use the shared Container props for width, colorway, spacing, and a section anchor. Pass action items as objects with \`content\`, \`url\`, and optional \`icon\` and \`icon_position\` keys.

### Drupal

Pass the CMS attributes as \`text_with_media__attributes: attributes.toArray()\` and supply processed body content. For images, map the media file URL and alternative text to \`text_with_media__image.src\` and \`text_with_media__image.alt\`. For video, collect source URLs and MIME types in \`text_with_media__video.sources\` and caption files in \`text_with_media__video.tracks\`. Drupal themes can enforce prop schemas with \`enforce_prop_schemas: true\`.

\`\`\`twig
{{ include('emulsify-ui-kit:text-with-media', {
  text_with_media__attributes: attributes.toArray(),
  text_with_media__heading: section_heading,
  text_with_media__text: content.field_section_copy,
  text_with_media__media_type: 'video',
  text_with_media__video: {
    title: video_title,
    sources: [{ src: video_url, type: video_mime_type }],
    tracks: caption_tracks,
  },
}, with_context: false) }}
\`\`\`

### WordPress

Map a block's heading and media metadata. Sanitize its copy in PHP with \`$context['copy_html'] = wp_kses_post((string) $block_copy);\`. Use phrasing-only markup for a rendered heading. For a video attachment, pass \`text_with_media__media_type: 'video'\` and group the title, sources, and tracks in \`text_with_media__video\`. For a trusted embedded player, set \`type: 'embed'\` in the video object and map its URL to \`embed_url\`.

\`\`\`twig
{% set block_copy %}{{ copy_html|raw }}{% endset %}
{{ include('emulsify-ui-kit:text-with-media', {
  text_with_media__heading: block_title,
  text_with_media__text: block_copy,
  text_with_media__image: {
    src: image_url,
    alt: image_alt,
    caption: image_caption,
  },
}, with_context: false) }}
\`\`\`

## Theming

The shared Container applies inherited color roles. Set \`--grid-spacing\` to customize the Side by Side gutter. Spotlight exposes these hooks on the wrapper or an ancestor.

- \`--text-with-media-spotlight-overlap\` sets the shared width of the media and panel. It defaults to \`--space-32\`, \`--space-48\`, and \`--space-64\` at the medium, large, and extra-large container breakpoints and is capped at 12% of the content width.
- \`--text-with-media-spotlight-background\` defaults to the current raised surface role, \`--clr-layer\`.
- \`--text-with-media-spotlight-shadow\` defaults to a shadow mixed from the colorway's \`--clr-body\`.
- \`--text-with-media-padding-spotlight\` adjusts the Spotlight panel padding and its default overlap. It follows the panel's responsive spacing when unset.

Set \`--text-with-media-gap-actions\` to adjust the space between actions. Check the contrast of panel content after overriding the background.

Structure keeps the responsive media layout, Spotlight overlap, and a neutral reading surface for Spotlight copy.

${componentStyling('text-with-media')}

## Changes from 1.x

The image-only section is now Text with Media. Use \`text-with-media\` as the component ID suffix and \`text_with_media__\` as the prop prefix. Map the old position prop to \`text_with_media__media_alignment\` and the old image slot to \`text_with_media__media_content\`. Replace the focus value \`image\` with \`media\`, and pass actions through \`text_with_media__ctas\`. On narrow containers, the media now sits between the heading and body. Use \`text_with_media__display\` to choose a layout and \`text_with_media__media_type\` to select built-in video.
`,
  },
};
