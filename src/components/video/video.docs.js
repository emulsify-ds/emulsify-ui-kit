/**
 * @file Documents Video in Storybook.
 */

export default {
  description: {
    component: `
## Overview

Video plays a native HTML video or displays a titled video from an embed URL. Both can start behind a click-to-play preview.

Use Embed when a third-party widget needs a responsive titled iframe or trusted composed markup with an optional caption.
Use Audio Player for an audio recording with a waveform, native audio fallback, and an optional transcript link.

## Anatomy & composition

The responsive player contains either native video with ordered sources and optional WebVTT tracks or a titled iframe. A foreground preview adds a native play button over the player. A visible caption or credit adds a figure caption below it.

## Variants

Use \`video__type: 'html5'\` with \`video__sources\` or \`video__type: 'embed'\` with \`video__embed_url\`. Set \`video__aspect_ratio\` to \`16:9\` (the default), \`4:3\`, \`1:1\`, or \`9:16\` for either player. Native video fits within this frame and keeps its intrinsic proportions. Set \`video__preload\` to \`none\`, \`metadata\` (the default), or \`auto\` to hint how much data the browser should load.

For a foreground preview, set \`video__show_placeholder: true\`. The preview uses \`video__placeholder_src\`, falls back to the native \`video__poster\` when available, and can show the play button on a solid backdrop. The native poster remains a separate setting. Use \`video__autoplay: true\` for muted background playback on native video. Background playback uses its own play and pause toggle.

\`video__show_caption\` and \`video__show_credit\` default to true. Set either flag to false to hide its matching text. Storybook's single Video story lets you control the width, aspect ratio, player type, foreground preview, caption, and credit. The native player uses the schema's fixture for sources, tracks, and poster settings.

## Accessibility

Give each video a title that identifies it. Provide synchronized captions for speech and meaningful sound. Supply audio descriptions when visuals convey essential information, and offer a transcript as a companion. The visible figure caption describes the clip and the text track supplies timed captions. Set \`video__placeholder_alt\` when the preview image conveys information. Leave it empty when the image is decorative.

The foreground play button becomes available when JavaScript attaches. While the preview is up, the underlying player is inert so the keyboard and screen reader reach the play button first. Activate it with Enter or Space. The player becomes available and receives focus before the play button is disabled and the preview clears. If the player cannot receive focus, focus moves to its wrapper. The browser or embed provider then supplies the playback and caption controls. An embedded player starts automatically after activation when its provider supports the autoplay request. With JavaScript off, the preview stays hidden and the browser's controls or the iframe remain available.

Background video starts muted only when the viewer allows motion. Its toggle offers play or pause as appropriate. When a viewer enables reduced motion, automatic playback pauses. Set \`video__decorative\` for ambient background footage so assistive technology can skip the footage while the enhanced playback toggle remains available.

### Testing checklist

- With a foreground preview, tab to Play and confirm that the covered player is skipped. Activate Play with Enter or Space and check that focus moves to the player and its controls are reachable.
- With JavaScript off, check that the foreground preview is hidden and that both native and embedded players stay usable.
- With a screen reader, confirm the video title, the play button label, and the available playback and caption controls. Review captions and descriptions against the media.
- At 400% zoom, confirm the player and its controls fit and remain reachable.
- Check contrast for captions, playback controls, and visible focus against their surfaces in light and dark themes.
- Enable reduced motion before loading a background video, then check that it stays paused until activated. Start playback and verify the pause toggle and its updated label.

## Content guidelines

Choose a preview image and native poster that establish context for the video. Match the frame ratio to the footage where possible. Keep credits and figure captions concise. When selecting an embed provider, confirm that its player supports captions and works with a keyboard.

## Integration

### Drupal

In a Drupal template, pass the caller's attributes as a plain map and isolate the component's context. Map media fields to the video source and track URLs. For an embedded player, pass the provider URL in \`video__embed_url\` and its accessible title in \`video__title\`. Translate UI labels in the integration.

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

Pass the attachment URL and source MIME type to Timber as plain data. Build caption track records in PHP and translate interactive control labels in the theme. [Load component behaviors in WordPress](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal)

\`\`\`twig
{{ include('emulsify-ui-kit:video', {
  video__title: post.title,
  video__sources: [{ src: video_url, type: 'video/mp4' }],
  video__tracks: [{ src: captions_url, srclang: 'en', label: __('English', 'textdomain') }],
  video__show_placeholder: true,
  video__placeholder_src: preview_url,
  video__play_label: __('Play video', 'textdomain'),
  video__pause_label: __('Pause video', 'textdomain'),
}, with_context: false) }}
\`\`\`

## Theming

Use the parent block and additional classes for placement. Scope \`--video-backdrop\` to change the player backdrop from its default black. The playback control and focus indicator use inherited theme roles.

## Changes from 1.x

Convert \`video__urls\` to source objects and pass an embed URL and title in place of an iframe fragment. Use \`video__poster\` for the browser's native poster and \`video__show_placeholder\` with \`video__placeholder_src\` for the foreground preview. \`video__show_caption\` keeps its name, while \`video__show_copyright\` maps to \`video__show_credit\` and \`video__copyright\` to \`video__credit\`. Video supplies its own playback behavior.
`,
  },
};
