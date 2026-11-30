/**
 * @file Verifies Audio Player rendering and supported inputs.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:audio-player');

function renderPlayer(props) {
  document.body.innerHTML = template.render(props);
  return document.body.firstElementChild;
}

test('uses native controls with ordered sources and user-initiated playback', () => {
  const player = renderPlayer({
    audio_player__sources: [
      { src: '/audio/recording.ogg', type: 'audio/ogg' },
      '/audio/recording.mp3',
    ],
    audio_player__label: 'Oral history interview',
    autoplay: true,
    audio_player__autoplay: true,
  });
  const mount = player.querySelector('.js-audio-player__waveform');
  const audio = mount.querySelector('audio.js-audio-player__audio');

  expect(audio.parentElement).toBe(mount);
  expect({ ...mount.dataset }).toEqual({});
  expect(audio.controls).toBe(true);
  expect(audio.hasAttribute('autoplay')).toBe(false);
  expect(audio.getAttribute('aria-label')).toBe('Oral history interview');
  expect(audio.getAttribute('preload')).toBe('none');
  expect(
    [...audio.querySelectorAll('source.js-audio-player__source')].map(
      (source) => [source.getAttribute('src'), source.getAttribute('type')],
    ),
  ).toEqual([
    ['/audio/recording.ogg', 'audio/ogg'],
    ['/audio/recording.mp3', null],
  ]);
  const fallback = audio.querySelector('a');
  expect(fallback.getAttribute('href')).toBe('/audio/recording.ogg');
  expect(fallback.textContent).toBe(
    'Your browser does not support audio playback. Open the audio file.',
  );
});

test('exposes the default waveform settings and labels on the behavior root', () => {
  const player = renderPlayer({
    audio_player__sources: ['/audio/recording.mp3'],
    audio_player__show_info: null,
  });

  expect(player.classList.contains('js-audio-player')).toBe(true);
  expect({ ...player.dataset }).toEqual({
    audioPlayerWaveformStyle: 'mirror',
    audioPlayerShowPlayButton: 'true',
    audioPlayerShowInfo: 'true',
    audioPlayerShowTime: 'true',
    audioPlayerShowHoverTime: 'true',
    audioPlayerPlayLabel: 'Play',
    audioPlayerPauseLabel: 'Pause',
    audioPlayerSeekLabel: 'Seek',
    audioPlayerSeekValueLabel: '%1$s of %2$s',
    audioPlayerMuteLabel: 'Mute',
    audioPlayerVolumeLabel: 'Volume',
    audioPlayerErrorText: 'Unable to load audio',
  });
});

test('preserves false waveform flags and forwards recording metadata', () => {
  const player = renderPlayer({
    audio_player__sources: ['/audio/recording.mp3'],
    audio_player__waveform_style: 'bars',
    audio_player__show_play_button: false,
    audio_player__show_info: false,
    audio_player__show_time: false,
    audio_player__show_hover_time: false,
    audio_player__title: 'Stories & songs',
    audio_player__artist: 'City archives',
  });

  expect({ ...player.dataset }).toMatchObject({
    audioPlayerWaveformStyle: 'bars',
    audioPlayerShowPlayButton: 'false',
    audioPlayerShowInfo: 'false',
    audioPlayerShowTime: 'false',
    audioPlayerShowHoverTime: 'false',
    audioPlayerTitle: 'Stories & songs',
    audioPlayerArtist: 'City archives',
  });
});

test('forwards playback preferences without hiding the transcript', () => {
  const player = renderPlayer({
    audio_player__sources: ['/audio/recording.mp3'],
    audio_player__preload: 'metadata',
    audio_player__loop: true,
    audio_player__muted: true,
    audio_player__no_download: true,
    audio_player__transcript_url: '/transcripts/interview',
    audio_player__transcript_label: 'Read the interview transcript',
  });
  const audio = player.querySelector('audio');

  expect(audio.getAttribute('preload')).toBe('metadata');
  expect(audio.loop).toBe(true);
  expect(audio.defaultMuted).toBe(true);
  expect(audio.getAttribute('controlslist')).toBe('nodownload');
  expect(audio.querySelector('a')).toBeNull();
  expect(audio.querySelector('p').textContent).toBe(
    'Your browser does not support audio playback.',
  );
  const transcript = player.querySelector('.audio-player__transcript');
  expect(transcript.parentElement).toBe(player);
  expect(transcript.getAttribute('href')).toBe('/transcripts/interview');
  expect(transcript.textContent).toBe('Read the interview transcript');
});

test('displays a transcript even when audio sources are absent', () => {
  const player = renderPlayer({ audio_player__transcript_url: '#transcript' });
  expect(player.querySelector('audio')).toBeNull();
  expect(player.querySelector('a').textContent).toBe('Read the transcript');
});

test('ignores empty sources and unsupported URL schemes', () => {
  expect(
    renderPlayer({
      audio_player__sources: ['', {}, 'javascript:void(0)'],
      audio_player__transcript_url: 'javascript:void(0)',
    }),
  ).toBeNull();
});
