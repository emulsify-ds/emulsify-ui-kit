/**
 * @file Presents waveform, transcript, and native playback controls.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import schema from './audio-player.component.yml';
import docs from './audio-player.docs.js';
import './audio-player.js';
import template from './audio-player.twig';

const width = createContainerWidthControls({ componentName: 'Audio Player' });
const theme = createContainerThemeControls({ componentName: 'Audio Player' });
const {
  audio_player__waveform_style,
  audio_player__show_play_button,
  audio_player__show_info,
  audio_player__show_time,
  audio_player__show_hover_time,
  ...fixture
} = argsFromSchema(schema.props);
const appearance = { category: 'Appearance' };
const transcriptId = 'chime-transcript';
const percy = {
  waitForSelector:
    '[data-audio-player-state="ready"], .audio-player:not(.js-audio-player) audio',
  additionalSnapshots: [
    {
      name: 'Components/Audio Player: With Transcript',
      args: { showTranscriptLink: true },
    },
    {
      name: 'Components/Audio Player: No JavaScript',
      args: { enhanceWithJavaScript: false },
    },
  ],
};

export default {
  title: 'Components/Audio Player',
  tags: ['autodocs'],
  parameters: { docs, percy },
  render: renderTwig(
    withStorybookContainer(
      ({
        audio_player__waveform_style,
        audio_player__show_play_button,
        audio_player__show_info,
        audio_player__show_time,
        audio_player__show_hover_time,
        showTranscriptLink,
        enhanceWithJavaScript,
      }) => {
        let audio = template({
          ...fixture,
          audio_player__waveform_style,
          audio_player__show_play_button,
          audio_player__show_info,
          audio_player__show_time,
          audio_player__show_hover_time,
          audio_player__transcript_url: showTranscriptLink
            ? `#${transcriptId}`
            : null,
        });
        if (!enhanceWithJavaScript) {
          // Suppress the behavior hook so Storybook can preview native playback.
          const markup = document.createElement('template');
          markup.innerHTML = audio;
          markup.content.firstElementChild?.classList.remove('js-audio-player');
          audio = markup.innerHTML;
        }
        const transcript = showTranscriptLink
          ? `<p id="${transcriptId}">A short sequence of soft chime notes, fading out at the end.</p>`
          : '';
        return audio + transcript;
      },
    ),
  ),
  args: {
    ...width.args,
    ...theme.args,
    audio_player__waveform_style,
    audio_player__show_play_button,
    audio_player__show_info,
    audio_player__show_time,
    audio_player__show_hover_time,
    showTranscriptLink: false,
    enhanceWithJavaScript: true,
  },
  argTypes: {
    ...width.argTypes,
    ...theme.argTypes,
    audio_player__waveform_style: {
      name: 'Waveform Style',
      control: {
        type: 'select',
        labels: {
          mirror: 'Mirror',
          bars: 'Bars',
          line: 'Line',
          blocks: 'Blocks',
          dots: 'Dots',
          seekbar: 'Seekbar',
        },
      },
      options:
        schema.props.properties.audio_player__waveform_style.enum.filter(
          Boolean,
        ),
      if: { arg: 'enhanceWithJavaScript', truthy: true },
      table: appearance,
    },
    audio_player__show_play_button: {
      name: 'Show Play Button',
      description:
        'Show a separate play and pause control beside the waveform.',
      control: 'boolean',
      if: { arg: 'enhanceWithJavaScript', truthy: true },
      table: appearance,
    },
    audio_player__show_info: {
      name: 'Show Info Row',
      description: 'Show the title, artist, and any time or volume controls.',
      control: 'boolean',
      if: { arg: 'enhanceWithJavaScript', truthy: true },
      table: appearance,
    },
    audio_player__show_time: {
      name: 'Show Time',
      description: 'Show the current and total playback time in the info row.',
      control: 'boolean',
      if: { arg: 'audio_player__show_info', truthy: true },
      table: appearance,
    },
    audio_player__show_hover_time: {
      name: 'Show Hover Time',
      description: 'Preview the position under the pointer on the waveform.',
      control: 'boolean',
      if: { arg: 'enhanceWithJavaScript', truthy: true },
      table: appearance,
    },
    showTranscriptLink: {
      name: 'Show Transcript Link',
      control: 'boolean',
      table: { category: 'Content' },
    },
    enhanceWithJavaScript: {
      name: 'Enhance With JavaScript',
      control: 'boolean',
      table: { category: 'Behavior' },
    },
  },
};

export const AudioPlayer = {};
