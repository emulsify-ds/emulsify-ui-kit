/**
 * @file Documents Banner in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Use Banner for a section introduction that pairs a copy panel and up to two actions with prominent media. Choose Color Block for media beside a contrasting panel or Overlay for edge-to-edge decorative media behind a panel in the section's palette.

Use Page Title when the page needs its primary \`h1\` with a place for optional breadcrumbs above it.
Use Hero when the introduction needs a display heading with a configurable level and a tall layout option.

### When to use

- Introduce a section with a short heading, a related image or video, and up to two actions.
- Use Color Block when an informative image or video needs to sit beside the introduction.
- Use Overlay when decorative media can crop behind a short panel without losing useful information.

### When not to use

- Use Page Title when the page needs a primary heading with optional breadcrumbs.
- Use Hero when an introduction needs a display heading and a tall layout option.
- Use Text with Media when several paragraphs belong alongside the image or video.

## Anatomy & composition

The copy panel holds the overline, heading, supporting text, and actions. In Color Block, media takes about two-thirds of the row on wider sections. The media slot accepts composed markup, and the caption slot supplies a figure caption for that media. In Overlay, a built-in image or native video covers the outer Container edge to edge. The texture sits above the gradient, and the media shows through both. The copy panel and any caption stay within the Container's inner width. The caption has its own solid background.

In Classic, a single action uses the filled primary CTA style. Two actions use stacked link-style CTAs with an arrow or the supplied icon on the right. In Air, the first action uses primary glass. The second uses a text link in an ordinary Color Block, regular glass over a photo, and clear glass over a gradient. Destination actions remain links for keyboard and assistive technology.

Pass the rendered introduction in \`banner__text\`. The introduction, media and caption keep their own styles.

| Markup input | Handling |
| --- | --- |
| \`banner__text\` | Markup, not formatted. Pass a render array or sanitized markup marked safe; plain strings are escaped. |

## Variants

Set \`banner__style\` to \`color-block\` (the default) or \`overlay\`. Overlay accepts an image with a valid \`banner__image.src\` or a native video with a valid source in \`banner__video.sources\`. Either can sit under a gradient. Banner uses Color Block for custom media. Without a gradient or a valid media source, it falls back to Color Block.

Set \`banner__media_type\` to \`image\`, \`video\`, or \`none\`. Image is the default. The media slot takes priority over the selected type. For Color Block video, set \`banner__video.show_placeholder\` to show a play overlay with artwork from its poster when available. Overlay plays the native video as a muted, looping background and uses its poster while the video is unavailable.

In Color Block, the media sits to the left of the copy from the medium container breakpoint and above the copy at narrower widths. The copy comes first in reading order in both styles. Set \`banner__alignment\` to \`left\`, \`center\`, or \`right\` to align the copy and actions. From the medium breakpoint, the same setting positions the Overlay panel within the inner content area.

<a href="./?path=/story/layout-container--gradients" target="_blank" rel="noopener">Compare the gradients</a> in the current colorway. Leave \`banner__gradient\` at \`none\` or choose \`option-1\`, \`option-2\`, or \`option-3\` to paint a gradient in the selected colorway's dark variation. In <a href="./?path=/story/components-banner--banner&args=banner__style:overlay;banner__gradient:option-1;banner__texture:waves;showSecondaryCta:!true" target="_blank" rel="noopener">Overlay</a> the gradient is translucent over media. Set \`banner__media_type: 'none'\` to show the gradient without an image or video. <a href="./?path=/story/components-banner--banner&args=banner__style:color-block;banner__gradient:option-1;banner__texture:none;showSecondaryCta:!true" target="_blank" rel="noopener">Color Block</a> keeps its inline media. Set \`banner__texture: 'waves'\` for a texture above the gradient or \`none\` to remove the pattern.

Banner defaults to wide width, left alignment, two spacing units, and a Dot Grid texture. The Banner story starts with Color Block, an image, and one action. Use the toolbar to select a colorway and the Controls panel to change the style, texture, alignment, media, and actions.

## Accessibility

Choose a heading level that fits the page. Supply a unique \`banner__id\` to make the heading label the section. Give informative images in Color Block meaningful alternative text and mark decorative images accordingly. Give foreground video a descriptive title and supply captions for meaningful audio. In Color Block, video uses native controls and starts paused. Activating an enabled placeholder starts playback and moves focus to the player.

Overlay media is decorative. Its background video uses Video's playback behavior and starts muted. With reduced motion, the poster stays visible until the viewer presses Play. In forced colors mode, playback stops and the decorative background and its control disappear. When the control returns, the viewer can resume playback.

CTA actions follow source order and use their native keyboard behavior. Static text, links, and media remain available without Drupal behavior attachment. Keep any essential information visible in the banner text, including when decorative media is unavailable.

### Testing checklist

- Tab through CTA and media controls in order and confirm each can be operated from the keyboard. When the video placeholder is enabled, activate it and check that focus moves to the player.
- With a screen reader, check the heading, section name, action labels, and informational media alternatives. Confirm decorative Overlay media is skipped and its playback button announces Play or Pause as appropriate.
- Load an Overlay video with reduced motion enabled. Confirm playback stays paused until requested, and use the keyboard to play and pause the video.
- At 400% zoom, check that content wraps and media controls fit the banner.
- Check the panel, caption and actions over bright and dark media and with the media unavailable in every colorway you use. Text needs at least 4.5:1. Check visible focus indicators against the surfaces they touch.

## Content guidelines

Keep the heading short and the supporting copy focused so they fit the narrower panel. Give each action a distinct destination and descriptive label. Choose Overlay images and footage that can crop with the section. Put essential information in the copy or caption, or use Color Block for an informative image or video. Color Block video retains its player aspect ratio.

## Integration

Pass slot variables by name when including this component (\`banner__media_content\`, \`banner__media_caption_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots. For decorative cover media, pass \`banner__style: 'overlay'\` with the image URL or select \`video\` and pass native video sources and a poster.

### Drupal

In a Drupal template, pass the CMS attributes as \`banner__attributes: attributes.toArray()\` and isolate the component's context.

Render \`banner\` with the consuming theme's SDC prefix. Supply \`banner__ctas\` as a list of items with \`content\` and \`url\`. Use an entity or field identifier as \`banner__id\` and link to \`#section-{id}\`. For custom media, fill \`banner__media_content\` and optionally \`banner__media_caption_content\`. For a native video, select \`banner__media_type: 'video'\` and pass \`banner__video\` with \`sources\`, \`title\`, and \`tracks\`.

\`\`\`twig
{{ include('emulsify-ui-kit:banner', {
  banner__attributes: attributes.toArray(),
  banner__heading: banner_title,
  banner__text: content.field_banner_intro,
  banner__media_type: 'image',
  banner__image: {
    src: banner_image_url,
    alt: banner_image_alt,
  },
  banner__ctas: [{ content: 'View event details'|t, url: event_url }],
}, with_context: false) }}
\`\`\`

### WordPress

Sanitize the introduction in PHP with \`$context['intro_html'] = wp_kses_post((string) $intro);\`, then capture the result for \`banner__text\`.

Map a post title, image, and destination to props. Set the media type to video for native sources or use the media slot for a separately rendered embed.

\`\`\`twig
{% set introduction %}{{ intro_html|raw }}{% endset %}
{{ include('emulsify-ui-kit:banner', {
  banner__heading: post.title,
  banner__text: introduction,
  banner__media_type: 'image',
  banner__image: {
    src: post.thumbnail.src,
    alt: post.thumbnail.alt,
  },
  banner__ctas: [{ content: __('View event details', 'textdomain'), url: post.link }],
}, with_context: false) }}
\`\`\`

## Theming

Set the shared section width, spacing, and colorway props. The banner inherits surrounding color roles when both colorway props are omitted. In Overlay, the width setting still sizes the inner content area. Set \`banner__texture\` to \`waves\`, \`blueprint\`, \`dot-grid\`, \`contour\`, or \`none\`. The neutral colorway tint gives Overlay media a subtle texture. Use \`--container-texture-color\` on the section wrapper to change the tint, or choose \`none\` to remove the texture.

In Classic, Color Block uses the opposite variation of the named colorway and Overlay uses the surrounding variation. Classic paints both panels with opaque fills. In Air, Color Block uses the section's color roles and regular glass. Air Overlay uses photo glass over media. Over the brand gradient, both Air styles use clear glass and white text.

In both skins, the outer Container and the Color Block copy and media have square corners, including when they stack. Air rounds the floating Overlay panel with the lg radius. Buttons keep their own corner treatment.

Scope \`--banner-panel-background\` to customize the copy panel fill, and check text contrast again whenever the panel fill or texture tint changes. Use \`--banner-gap\` for the layout gap and \`--banner-media-position\` for the crop position. The default crop position is center top.

Set \`--banner-padding\` for the copy panel inset. The texture tint hook can be set on the section or an ancestor.

Structure preserves the media crop and placement, action spacing, and an opaque reading surface over media.

${componentStyling('banner')}

## Changes from 1.x

Use \`banner__heading_level\` and \`banner__ctas\`, and migrate media and caption overrides to \`banner__media_content\` and \`banner__media_caption_content\`. Set \`banner__media_type: 'video'\` when passing \`banner__video.sources\`. Image is the default media type and uses \`banner__image.src\`. Color Block is the default layout. Use \`banner__alignment\` for copy and Overlay panel alignment. Color Block uses a fixed media position. Set spacing to \`one\` and texture to \`none\` to match the previous 2.0 prerelease spacing and texture. Two actions now use the stacked link treatment.
`,
  },
};
