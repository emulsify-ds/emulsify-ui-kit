/**
 * @file Documents Audio Player in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Use Audio Player for an on-demand recording with a seekable waveform and native audio playback as a fallback.

Use Video when viewers need native video controls and optional caption tracks or a dedicated embedded video player.
Use Embed when a third-party widget needs a responsive titled iframe or trusted composed markup with an optional caption.

### When to use

- Publish a recording that listeners can start and replay on demand.
- Offer waveform seeking when listeners may want to jump to a point in a recording.
- Offer a transcript beside a recording when it includes speech or other meaningful sound.

### When not to use

- Use Video when readers need to see moving images as well as hear sound.
- Use Embed for a trusted third-party player or widget supplied as an iframe.
- Use native audio controls if a long recording makes downloading and decoding the full waveform impractical.

## Anatomy & composition

The native audio element holds the sources in playback preference order. With JavaScript, the waveform and optional playback button take its place. The optional info row shows the recording's details and elapsed and total time. The transcript link sits beneath the player and remains available independently of playback.

## Variants

Choose Mirror (the default), Bars, Line, Blocks, Dots, or Seekbar with \`audio_player__waveform_style\`.

- **Play button** shows a separate play and pause button beside the waveform.
- **Info row** shows the title, artist, and any time or volume controls under the waveform.
- **Time** shows the current and total playback time when the info row is visible.
- **Hover time** previews the position under the pointer on the waveform.

All four toggles default to on. Set preload, mute, or loop to suit the recording. Playback starts on a listener's action.

Use Show Transcript Link to preview the player with a transcript. Turn off Enhance With JavaScript to preview the native browser player.

## Accessibility

Give each recording a distinct \`audio_player__label\`. It names the waveform group or the native audio element. The play button is named Play or Pause according to playback state. The waveform is a slider named Seek that announces the current position and duration. Load errors announce the configured error message.

Use Tab to reach the play button and waveform. Activate the play button with Enter or Space. On the waveform, Space toggles playback. Once the duration is available, arrow keys seek by five seconds, Page Up and Page Down seek by ten seconds, and Home and End jump to the start and end. The waveform's Space shortcut remains available with the play button hidden. Clicking the player outside its interactive controls focuses the group. There, 0–9 seek to tenths of the recording, M toggles mute, and the arrow keys seek or change volume.

A player that starts muted exposes a mute toggle and volume slider in the info row. If that row is hidden, the native player stays in place so listeners can unmute. Hover time supplements the seek slider and its announced value.

Without JavaScript, listeners use the browser's native audio controls. Their names and shortcuts vary by browser. Provide an accessible transcript that includes meaningful sounds as well as speech.

### Testing checklist

- Use the keyboard to play, pause, seek, and reach the transcript. Repeat with the play button hidden and use Space on the waveform.
- With a screen reader, verify the group name, the Play and Pause names as playback changes, and the waveform slider's name and time value.
- Start the player muted and confirm you can unmute it. Hide the info row and confirm the native controls remain available.
- Disable JavaScript and verify the native controls and transcript link work.
- At 400% zoom, verify that the waveform and controls fit and the transcript link wraps.
- In light and dark variations, check text, the play button, waveform progress, and visible focus for contrast. Inspect the native controls in the browsers you support.

## Content guidelines

Supply a descriptive title and credit the artist when known. Use a link label that identifies the transcript, especially when there are several recordings on the page. The player loads lazily as it approaches the viewport. Drawing the waveform downloads and decodes the full recording regardless of the preload hint, so check the file size and loading cost of long recordings.

## Integration

Emulsify CLI 2.6.0 or later installs \`@arraypress/waveform-player\` at exactly \`2.1.0\` with this component. Build the consuming theme to bundle the player and the styles for its active skin. A cross-origin recording needs CORS headers for the library to draw its waveform from the audio. Without those headers, the library can display a placeholder shape.

### Drupal

In a Drupal template, pass the CMS attributes as \`audio_player__attributes: attributes.toArray()\` and isolate the component's context.

Drupal discovers component assets beside the component metadata. If the theme emits assets separately under \`dist/js\` and \`dist/css\`, attach Audio Player's built script and stylesheet through a theme library. Give that library the \`core/drupal\` and \`core/once\` dependencies.

Pass \`audio_player__sources\` as source URLs or objects with \`src\` and an optional MIME \`type\`. Set \`audio_player__transcript_url\` to a page or an anchor containing the transcript.

\`\`\`twig
{{ include('emulsify-ui-kit:audio-player', {
  audio_player__attributes: attributes.toArray(),
  audio_player__sources: [{ src: recording_url, type: 'audio/mpeg' }],
  audio_player__title: recording_title,
  audio_player__play_label: 'Play'|t,
  audio_player__pause_label: 'Pause'|t,
  audio_player__transcript_url: transcript_url,
  audio_player__transcript_label: 'Read the transcript'|t,
}, with_context: false) }}
\`\`\`

### WordPress

Pass a media-library URL and the URL of an accessible transcript. Build the theme and load \`src/util/behaviors.js\` before the component scripts. [Load component behaviors in WordPress](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal)

\`\`\`twig
{{ include('emulsify-ui-kit:audio-player', {
  audio_player__sources: [{ src: recording_url, type: 'audio/mpeg' }],
  audio_player__label: post.title,
  audio_player__play_label: __('Play', 'textdomain'),
  audio_player__pause_label: __('Pause', 'textdomain'),
  audio_player__transcript_url: transcript_url,
  audio_player__transcript_label: __('Read the transcript', 'textdomain'),
}, with_context: false) }}
\`\`\`

### Standalone Twig

Load the behavior shim before the component scripts. Resolve the waveform player's module import with a bundler or import map and load the compiled component stylesheet. Without the enhanced assets, listeners get the native player. [Standalone Twig requirements](https://github.com/emulsify-ds/emulsify-ui-kit#standalone-twig)

## Theming

Set the hooks on the player to override its color defaults.

- \`--audio-player-waveform-color\` defaults to an equal sRGB mix of \`--clr-body\` and \`--clr-background\`.
- \`--audio-player-progress-color\` defaults to \`--clr-body\`.
- \`--audio-player-control-color\` defaults to \`--clr-heading\`.

The info row uses \`--clr-body\` for the title and \`--clr-secondary\` for the artist and time. The tooltip pairs \`--clr-background\` text with \`--clr-heading\`. Focus uses \`--clr-focus\`. The native controls follow the browser's appearance, and the transcript link inherits the colorway's link styles.

Structure only keeps the waveform, playback controls, seek handle, keyboard focus and native audio fallback. The played portion uses the System highlight. Air and Classic load the vendor stylesheet in their skin layers.

${componentStyling('audio-player')}

## Changes from 1.x

Replace \`audio_content\` with \`audio_player__sources\` and prefix the playback and wrapper options with \`audio_player__\`. Playback starts with the listener. The waveform player replaces the native controls when enhancement succeeds, and the native player remains the fallback.
`,
  },
};
