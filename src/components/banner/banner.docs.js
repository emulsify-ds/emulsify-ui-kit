/**
 * @file Documents Banner in Storybook.
 */

export default {
  description: {
    component: `
## Overview

Use Banner for a section introduction that pairs a copy panel and up to two actions with prominent media. Choose Color Block for media beside a contrasting panel or Overlay for an edge-to-edge decorative image behind a panel in the section's palette.

Use Page Title when the page needs its primary \`h1\` with a place for optional breadcrumbs above it.
Use Hero when the introduction needs a display heading with a configurable level and a tall layout option.

## Anatomy & composition

The copy panel holds the overline, heading, supporting text, and actions. In Color Block, media takes about two-thirds of the row on wider sections. The media slot accepts composed markup, and the caption slot supplies a figure caption for that media. In Overlay, the Image component covers the outer Container edge to edge and the texture sits over the image. The copy panel and any caption stay within the Container's inner width. The caption has its own solid background.

A single action uses the filled primary CTA style. Two actions use stacked link-style CTAs with an arrow or the supplied icon on the right. Destination actions remain links for keyboard and assistive technology.

## Variants

Set \`banner__style\` to \`color-block\` (the default) or \`overlay\`. Overlay requires a valid \`banner__image__src\` and the \`image\` media type. A custom media slot, a different media type, or a missing or invalid image URL uses Color Block.

Set \`banner__media_type\` to \`image\`, \`video\`, or \`none\`. Image is the default. The media slot takes priority over the selected type. Set \`banner__video__show_placeholder\` to show a play overlay over a video, with artwork from its poster when available.

In Color Block, media alignment sets the media's side from the medium container breakpoint. Below that breakpoint, Media Left puts media above the panel and Media Right puts it below. On wider sections, Overlay places the panel opposite the chosen media alignment. The copy comes first in reading order in both styles. \`banner__alignment\` aligns the copy and actions within the panel.

Banner defaults to wide width, left media alignment, two spacing units, and a Dot Grid texture. The Banner story starts in Sea Salt dark with Color Block, an image, and one action. Its labelled controls let you change the style, theme, texture, media, and actions.

## Accessibility

Choose a heading level that fits the page. Supply a unique \`banner__id\` to make the heading label the section. Give informative images in Color Block meaningful alternative text and mark decorative images accordingly. The Overlay image is decorative. Give video a descriptive title and supply captions for meaningful audio. Video uses native controls and starts paused. Activating an enabled placeholder starts playback and moves focus to the player.

CTA actions follow source order and use their native keyboard behavior. Static text, links, and media remain available without Drupal behavior attachment. Keep any essential information visible in the banner text, including when decorative media is unavailable.

### Testing checklist

- Tab through CTA and media controls in order and confirm each can be operated from the keyboard. When the video placeholder is enabled, activate it and check that focus moves to the player.
- With a screen reader, check the heading, section name, action labels, and informational media alternatives. Confirm the decorative Overlay image is skipped.
- At 400% zoom, check that content wraps and media controls fit the banner.
- Check text and link contrast against the panel and caption backgrounds in every theme you use. Text needs at least 4.5:1. Check visible focus indicators against the surfaces they touch.

## Content guidelines

Keep the heading short and the supporting copy focused so they fit the narrower panel. Give each action a distinct destination and descriptive label. Use a crop-friendly image. Put information carried by the decorative Overlay image into the copy or caption, or use Color Block for an informative image with alternative text. Video retains its player aspect ratio.

## Integration

Pass slot variables by name when including this component (\`banner__media_content\`, \`banner__media_caption_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots. For a decorative cover image, pass \`banner__style: 'overlay'\` with the image URL.

### Drupal

In a Drupal template, pass the CMS attributes as \`banner__attributes: attributes.toArray()\` and isolate the component's context.

Render \`banner\` with the consuming theme's SDC prefix. Supply \`banner__ctas\` as a list of items with \`content\` and \`url\`. Use an entity or field identifier as \`banner__id\` and link to \`#section-{id}\`. For custom media, fill \`banner__media_content\` and optionally \`banner__media_caption_content\`. For a native video, select \`banner__media_type: 'video'\` and pass the video sources, title, and caption tracks.

\`\`\`twig
{{ include('emulsify-ui-kit:banner', {
  banner__attributes: attributes.toArray(),
  banner__heading: banner_title,
  banner__media_type: 'image',
  banner__image__src: banner_image_url,
  banner__image__alt: banner_image_alt,
  banner__ctas: [{ content: 'View event details'|t, url: event_url }],
}, with_context: false) }}
\`\`\`

### WordPress

Map a post title, image, and destination to props. Set the media type to video for native sources or use the media slot for a separately rendered embed.

\`\`\`twig
{{ include('emulsify-ui-kit:banner', {
  banner__heading: post.title,
  banner__media_type: 'image',
  banner__image__src: post.thumbnail.src,
  banner__image__alt: post.thumbnail.alt,
  banner__ctas: [{ content: __('View event details', 'textdomain'), url: post.link }],
}, with_context: false) }}
\`\`\`

## Theming

Set the shared section width, spacing, and theme props. The banner inherits surrounding color roles when both theme props are omitted. In Overlay, the width setting still sizes the inner content area. Set \`banner__texture\` to \`waves\`, \`blueprint\`, \`dot-grid\`, \`contour\`, or \`none\`. The neutral theme tint gives the Overlay image a subtle texture. Use \`--container-texture-color\` on the section wrapper to change the tint, or choose \`none\` to remove the texture.

In Color Block, the copy panel uses the opposite variation of the same named theme, and its heading uses that panel's body color. Overlay uses the Container's palette and its standard heading color. For example, in a Sea Salt dark section, Color Block uses a Sea Salt light panel and Overlay uses a Sea Salt dark panel. Both panels have an opaque fill by default. Scope \`--banner-panel-background\` to customize the copy panel fill, and check text contrast again whenever the panel fill or texture tint changes. Use \`--banner-gap\` for the layout gap, \`--banner-media-radius\` for Color Block media corners, and \`--banner-media-position\` for the image crop position. The image crop defaults to center top.

## Changes from 1.x

Use \`banner__heading_level\` and \`banner__ctas\`, and migrate media and caption overrides to \`banner__media_content\` and \`banner__media_caption_content\`. Set \`banner__media_type: 'video'\` when passing \`banner__video__sources\`. Image is the default media type and uses \`banner__image__src\`. Color Block is the default layout. Set media alignment to \`right\`, spacing to \`one\`, and texture to \`none\` to match the previous 2.0 prerelease placement and spacing. Two actions now use the stacked link treatment.
`,
  },
};
