/**
 * @file Presents Components/Audio Player examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import { createContainerThemeControls } from '../../util/storybookContainerControls.js';
import schema from './audio-player.component.yml';
import docs from './audio-player.docs.js';
import './audio-player.js';
import template from './audio-player.twig';

const themeControls = createContainerThemeControls();
const waveformTable = { category: 'Waveform' };
const percy = { waitForSelector: '[data-audio-player-state="ready"]' };

export default {
  title: 'Components/Audio Player',
  tags: ['autodocs'],
  parameters: { docs },
  render: renderTwig(withStorybookContainer(template)),
  args: { ...argsFromSchema(schema.props), ...themeControls.args },
  argTypes: {
    ...themeControls.argTypes,
    audio_player__waveform_style: {
      name: 'Waveform style',
      control: 'select',
      options:
        schema.props.properties.audio_player__waveform_style.enum.filter(
          Boolean,
        ),
      table: waveformTable,
    },
    audio_player__show_play_button: {
      name: 'Play button',
      description:
        'Play button shows a separate play and pause control beside the waveform.',
      control: 'boolean',
      table: waveformTable,
    },
    audio_player__show_info: {
      name: 'Info row',
      description:
        'Info row shows the title, artist, and any time or volume controls.',
      control: 'boolean',
      table: waveformTable,
    },
    audio_player__show_time: {
      name: 'Time',
      description:
        'Time shows the current and total playback time in the info row.',
      control: 'boolean',
      if: { arg: 'audio_player__show_info', truthy: true },
      table: waveformTable,
    },
    audio_player__show_hover_time: {
      name: 'Hover time',
      description:
        'Hover time previews the position under the pointer on the waveform.',
      control: 'boolean',
      table: waveformTable,
    },
  },
};

export const AudioPlayer = { parameters: { percy } };

const transcriptId = 'chime-transcript';

export const WithTranscript = {
  parameters: { percy },
  args: { audio_player__transcript_url: `#${transcriptId}` },
  render: renderTwig(
    withStorybookContainer(
      (args) =>
        `${template(args)}<p id="${transcriptId}">A short sequence of soft chime notes, fading out at the end.</p>`,
    ),
  ),
};

export const NoJavaScript = {
  name: 'No JavaScript',
  render: renderTwig(
    withStorybookContainer((args) => {
      // Keep this story on the native path even when Storybook attaches behaviors.
      const markup = document.createElement('template');
      markup.innerHTML = template(args);
      markup.content.firstElementChild?.classList.remove('js-audio-player');
      return markup.innerHTML;
    }),
  ),
};
