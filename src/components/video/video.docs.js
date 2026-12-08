/**
 * @file Documents Video in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Video plays native HTML video, displays a titled embed, or wraps a video player provided by the integration. All three can start behind a click-to-play preview.

Use Embed when a third-party widget needs a responsive titled iframe or trusted composed markup with an optional caption.
Use Audio Player for an audio recording with a waveform, native audio fallback, and an optional transcript link.

### When to use

- Play a recording with native controls and captions.
- Present an embedded or supplied video player behind a still preview that readers can activate.
- Present a recording with a caption or production credit below the player.

### When not to use

- Use Audio Player for an audio-only recording with an optional transcript.
- Use Embed for a third-party widget such as an interactive map.
- Use Media Box to give a video its own section heading and introduction.

## Anatomy & composition

The responsive player contains either native video with ordered sources and optional WebVTT tracks or a titled iframe. Use \`video__media_content\` when your integration renders the player markup. A foreground preview adds a native play button over the player. Use \`video__placeholder_content\` to supply the preview artwork while keeping Video's play button. A visible caption or credit adds a figure caption below the player.

Supply rendered player and preview artwork with their own formatting in the media and placeholder slots.

## Variants

To generate the player from URLs, use \`video__type: 'html5'\` with \`video__sources\` or \`video__type: 'embed'\` with \`video__embed_url\`. Set \`video__aspect_ratio\` to \`16:9\` (the default), \`4:3\`, \`1:1\`, or \`9:16\` for either player. Native video fits within this frame and keeps its intrinsic proportions. Set \`video__preload\` to \`none\`, \`metadata\` (the default), or \`auto\` to hint how much data the browser should load for the generated native player.

For a foreground preview, set \`video__show_placeholder: true\`. Its artwork comes from \`video__placeholder_content\` first, then \`video__placeholder_src\`, then the native \`video__poster\` when available. The play button can also appear on a solid backdrop. Use \`video__autoplay: true\` for muted background playback on native video. Background playback uses its own play and pause toggle.

\`video__show_caption\` and \`video__show_credit\` default to true. Set either flag to false to hide its matching text. Storybook's single Video story lets you control the width, aspect ratio, player type, foreground preview, caption, and credit. The native player uses the schema's fixture for sources, tracks, and poster settings.

The Storybook embed preview loads a local demo page. An integration can pass a provider URL such as \`https://www.youtube-nocookie.com/embed/YRnVnlhjOBs\` as \`video__embed_url\`.

## Accessibility

Give each video a title that identifies it. Provide synchronized captions for speech and meaningful sound. Supply audio descriptions when visuals convey essential information, and offer a transcript as a companion. The visible figure caption describes the clip and the text track supplies timed captions. Set \`video__placeholder_alt\` or the artwork's own alt text when the preview image conveys information. Leave it empty when the image is decorative.

The foreground play button becomes available when JavaScript attaches. While the preview is up, the underlying player is inert so the keyboard and screen reader reach the play button first. Activate it with Enter or Space. The player becomes available and receives focus before the play button is disabled and the preview clears. If the player cannot receive focus, focus moves to its wrapper. The browser or embed provider then supplies the playback and caption controls. An embedded player starts automatically after activation when its provider supports the autoplay request. With JavaScript off, the preview stays hidden and the browser's controls or the iframe remain available.

Background video starts muted only when the viewer allows motion. Its toggle offers play or pause as appropriate. When a viewer enables reduced motion, automatic playback pauses. Set \`video__decorative\` for ambient background footage so assistive technology can skip the footage while the enhanced playback toggle remains available.

### Testing checklist

- With a foreground preview, tab to Play and confirm that the covered player is skipped. Activate Play with Enter or Space and check that focus moves to the player and its controls are reachable.
- With JavaScript off, check that the foreground preview is hidden and that both native and embedded players stay usable.
- When supplying player or artwork markup, repeat the focus and playback checks with the rendered fields in place. Confirm that the player is usable if the provider requires consent first.
- With a screen reader, confirm the video title, the play button label, and the available playback and caption controls. Review captions and descriptions against the media.
- At 400% zoom, confirm the player and its controls fit and remain reachable.
- Check contrast for captions, playback controls, and visible focus against their surfaces in light and dark themes.
- Enable reduced motion before loading a background video, then check that it stays paused until activated. Start playback and verify the pause toggle and its updated label.

## Content guidelines

Choose a preview image and native poster that establish context for the video. Match the frame ratio to the footage where possible. Keep credits and figure captions concise. When selecting an embed provider, confirm that its player supports captions and works with a keyboard.

## Integration

Pass trusted, rendered markup as either slot variable, or override its block with an isolated Twig \`embed\`. In \`video__media_content\`, supply one playable \`<video>\` or \`<iframe>\` and its accessible title, controls, and captions as appropriate. Extra field wrappers are supported. Video enables the preview only when it finds a player element during attachment. Raw media URLs and tracks can be omitted when the slot supplies the player. In \`video__placeholder_content\`, supply artwork such as an image or picture without interactive elements. Video supplies the overlay's play button. The integration controls URLs and accessibility attributes in all supplied markup.

### Drupal

In a Drupal template, pass CMS attributes as \`video__attributes: attributes.toArray()\` and translate UI labels. For a \`media--video.html.twig\` override that uses the oEmbed formatter, pass the full field render arrays to preserve their formatting and metadata. This example prefers the optional \`field_video_placeholder\` and falls back to the media thumbnail. Use the installed theme's machine name in the component ID, such as \`my_theme:video\`. If the theme build emits Video's stylesheet and behavior separately, attach both assets through the theme's asset configuration. Keep any contextual-links placeholder and its region attributes together on a theme wrapper outside the player.

\`\`\`twig
{% set placeholder_field = content.field_video_placeholder.0 is defined
  ? content.field_video_placeholder
  : content.thumbnail|default([]) %}

{% embed 'emulsify-ui-kit:video' with {
  video__attributes: attributes.toArray(),
  video__title: media.label(),
  video__type: 'embed',
  video__show_placeholder: placeholder_field.0 is defined,
  video__play_label: 'Play video'|t,
  media_field: content.field_media_oembed_video,
  placeholder_field: placeholder_field,
} only %}
  {% block video__media_content %}{{ media_field }}{% endblock %}
  {% block video__placeholder_content %}{{ placeholder_field }}{% endblock %}
{% endembed %}
\`\`\`

When passing URLs instead, map file fields to native sources and tracks or pass a trusted provider URL as \`video__embed_url\` with an accessible \`video__title\`.

\`\`\`twig
{{ include('emulsify-ui-kit:video', {
  video__attributes: attributes.toArray(),
  video__title: 'How to use the equipment'|t,
  video__sources: [{ src: media_url, type: 'video/mp4' }],
  video__tracks: [{ src: captions_url, srclang: 'en', label: 'English'|t }],
  video__show_placeholder: true,
  video__placeholder_src: preview_url,
  video__play_label: 'Play video'|t,
  video__pause_label: 'Pause video'|t,
}, with_context: false) }}
\`\`\`

### WordPress

Pass the attachment URL, MIME type, and caption track records as plain data to Timber to generate a native player. For existing markup, capture a trusted player and optional artwork in Twig and pass both slot values. The following example assumes the theme prepared an approved provider URL. Translate interactive control labels in the theme. [Load component behaviors in WordPress](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal)

\`\`\`twig
{% set player %}
  <iframe src="{{ embed_url|e('html_attr') }}" title="{{ post.title|e('html_attr') }}" allowfullscreen></iframe>
{% endset %}
{% set artwork %}
  {% if post.thumbnail %}
    <img src="{{ post.thumbnail.src|e('html_attr') }}" alt="{{ post.thumbnail.alt|e('html_attr') }}">
  {% endif %}
{% endset %}
{{ include('emulsify-ui-kit:video', {
  video__title: post.title,
  video__type: 'embed',
  video__media_content: player,
  video__placeholder_content: artwork,
  video__show_placeholder: post.thumbnail is not empty,
  video__play_label: __('Play video', 'textdomain'),
}, with_context: false) }}
\`\`\`

## Theming

Use the parent block and additional classes for placement. Scope \`--video-backdrop\` to change the player backdrop from its default black. The playback control and focus indicator use inherited theme roles.

${componentStyling('video')}

## Changes from 1.x

Convert \`video__urls\` to source objects. Use \`video__embed_url\` and \`video__title\` for a generated iframe, or move rendered player markup from \`video_content\` or \`video_embed\` to \`video__media_content\`. Move custom artwork from a \`video__placeholder\` block to \`video__placeholder_content\`. Use \`video__poster\` for the browser's native poster and \`video__show_placeholder\` with \`video__placeholder_src\` for a generated foreground preview. \`video__show_caption\` keeps its name, while \`video__show_copyright\` maps to \`video__show_credit\` and \`video__copyright\` to \`video__credit\`. Video supplies its own playback behavior.
`,
  },
};
