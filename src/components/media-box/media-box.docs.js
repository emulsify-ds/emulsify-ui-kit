/**
 * @file Documents Media Box in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Media Box places media below an optional heading and introduction in the shared section container.

Use Gallery for a collection of images with larger views or slide navigation.
Use Teaser when one destination needs a linked heading and a short preview with optional media or metadata.
Use Link Group when you need a flat list of CTA links with an optional navigation landmark.
Use Text with Media when copy should sit alongside or wrap around a related image or video on wider containers.
Use Callout when supporting copy leads to one or two prominent CTA links in a dedicated section.

### When to use

- Present an image or video on the page with an optional heading and introduction above it.
- Give a media item a caption or credit that stays with it.
- Present media supplied by a content field when it needs its own section.

### When not to use

- Use Image for a standalone picture that needs no section heading or introduction.
- Use Gallery for a collection readers can browse or enlarge.
- Use Text with Media when the copy should sit beside or wrap around the media.
- Use Teaser when the heading and summary lead readers to another page.

### Choose between Teaser, Media Box and Text with Media

| Need | Component |
| --- | --- |
| Preview a destination with a heading and short summary. | [Teaser](./?path=/docs/components-teaser--docs) |
| Present media below an introduction in its own section. | Media Box |
| Place formatted copy beside or around an image or video. | [Text with Media](./?path=/docs/components-text-with-media--docs) |

## Anatomy & composition

Pass media data in \`media_box__image\` or \`media_box__video\`. The \`media_box__media_content\` slot takes complete media markup. Image and Video handle their own captions and credits. Include any caption or credit within composed slot markup.

Supply the heading, subheading, introduction, and composed media with their own formatting when passing rendered content.

| Markup input | Handling |
| --- | --- |
| \`media_box__heading\`, \`media_box__subheading\`, \`media_box__text\` | Markup, not formatted. Pass a render array or sanitized markup marked safe; plain strings are escaped. |

## Variants

Select \`image\` or \`video\` with \`media_box__type\`. In \`media_box__video\`, set \`type\` to \`html5\` for native \`sources\` or \`embed\` for an \`embed_url\`. Give the player a title and supply tracks as needed.

## Accessibility

Provide meaningful alt text for images or mark them decorative. Choose a heading level that fits the page outline. Name videos and supply captions and a transcript when the content needs them. Check that any controls in composed media work with a keyboard and have visible focus.

The description and actions are available before any media behavior attaches. Include a textual alternative for any essential information in a custom media slot. The embedded player or service determines its own control names and keyboard support.

### Testing checklist

- Use the keyboard to tab through any media controls and links, operate them, and confirm focus can leave the media.
- With a screen reader, check the heading level, media names, and available alternatives.
- At 400% zoom, verify the media, caption, and actions fit the enclosing layout.
- Check contrast for text and focus indicators in light and dark themes, including any controls in the supplied slot.

## Content guidelines

Keep the introduction short. Use captions to explain how the media relates to the section and credits to identify the source.

## Integration

Pass slot variables by name when including this component (\`media_box__media_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots.

### Drupal

In a Drupal template, pass the CMS attributes as \`media_box__attributes: attributes.toArray()\` and isolate the component's context. Use the rendered introduction field for \`media_box__text\`. For a heading or subheading with HTML, use safe processed phrasing content.

\`\`\`twig
{{ include('emulsify-ui-kit:media-box', {
  media_box__attributes: attributes.toArray(),
  media_box__heading: content.field_media_heading.0,
  media_box__text: content.field_media_intro,
  media_box__image: {
    src: image_url,
    alt: image_alt,
    caption: caption,
  },
}, with_context: false) }}
\`\`\`

### WordPress

Use the featured image and its metadata or put markup from a provider in the media slot. Sanitize the introduction in PHP with \`$context['intro_html'] = wp_kses_post((string) $intro);\` before capturing it. Use the same capture for sanitized phrasing content in the heading or subheading.

\`\`\`twig
{% set media_intro %}{{ intro_html|raw }}{% endset %}
{{ include('emulsify-ui-kit:media-box', {
  media_box__heading: post.title,
  media_box__text: media_intro,
  media_box__image: {
    src: post.thumbnail.src,
    alt: post.thumbnail.alt,
    caption: post.thumbnail.caption,
  },
}, with_context: false) }}
\`\`\`

## Theming

Set container width, spacing, background, theme, and theme variation with the shared section props. Supply a page-unique \`media_box__id\` for a stable section anchor.

${componentStyling('media-box')}

## Changes from 1.x

Rename overrides of the \`media_box__media\` slot to \`media_box__media_content\`. Supply an image source or a video source explicitly. The old \`media_box__media\` prop can still supply an image URL.
`,
  },
};
