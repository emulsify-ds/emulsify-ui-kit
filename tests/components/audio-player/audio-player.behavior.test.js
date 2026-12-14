/**
 * @file Checks Audio Player enhancement, source selection, and cleanup.
 */

import once from '../../../node_modules/@drupal/once/src/once.js';

const { jest } = import.meta;
const construct = jest.fn();

jest.unstable_mockModule('@arraypress/waveform-player/no-autoinit', () => ({
  default: construct,
}));

globalThis.Drupal = { behaviors: {} };
globalThis.once = once;
await import('../../../src/components/audio-player/audio-player.js');
const behavior = Drupal.behaviors.emulsifyAudioPlayer;

function createPlayer(sources = '<source src="/test.mp3" type="audio/mpeg">') {
  const root = document.createElement('div');
  root.className = 'js-audio-player';
  root.innerHTML = `<div class="js-audio-player__waveform"><audio class="js-audio-player__audio" controls preload="none" aria-label="Interview">
      ${sources}
    </audio></div>`;
  const mount = root.firstElementChild;
  const audio = mount.firstElementChild;
  for (const source of audio.children) {
    source.className = 'js-audio-player__source';
  }
  jest.spyOn(audio, 'canPlayType').mockImplementation((type) => {
    return type === 'audio/mpeg' ? 'probably' : '';
  });
  document.body.append(root);
  return { root, mount, audio };
}

beforeEach(() => {
  construct.mockReset();
  construct.mockImplementation((mount, options) => {
    mount.classList.add('waveform-player');
    mount.tabIndex = -1;
    mount.replaceChildren(document.createElement('canvas'));
    return {
      options,
      destroy: jest.fn(() => mount.replaceChildren()),
      refreshTheme: jest.fn(),
      setMuted: jest.fn(),
    };
  });
});

afterEach(() => {
  behavior.detach(document, {}, 'unload');
  document.body.replaceChildren();
  jest.restoreAllMocks();
});

test('configures the waveform, preserves the player name, and marks a loaded track ready', () => {
  const { root, mount, audio } = createPlayer();
  audio.preload = 'metadata';
  audio.loop = true;
  Object.assign(root.dataset, {
    audioPlayerWaveformStyle: 'bars',
    audioPlayerShowPlayButton: 'false',
    audioPlayerShowInfo: 'true',
    audioPlayerShowTime: 'false',
    audioPlayerShowHoverTime: 'false',
    audioPlayerTitle: 'Nine-second chime',
    audioPlayerArtist: 'Emulsify UI Kit',
    audioPlayerSeekLabel: 'Seek within the recording',
    audioPlayerSeekValueLabel: '%1$s elapsed out of %2$s',
    audioPlayerErrorText: 'Audio is unavailable',
  });

  behavior.attach(root);
  const [[element, options]] = construct.mock.calls;

  expect(element).toBe(mount);
  expect(options).toEqual(
    expect.objectContaining({
      url: new URL('/test.mp3', document.baseURI).href,
      waveformStyle: 'bars',
      showControls: false,
      showInfo: true,
      showTime: false,
      showHoverTime: false,
      title: 'Nine-second chime',
      artist: 'Emulsify UI Kit',
      seekLabel: 'Seek within the recording',
      seekValueText: '%1$s elapsed out of %2$s',
      errorText: 'Audio is unavailable',
      lazy: true,
      preload: 'metadata',
      loop: true,
      showVolume: false,
      showBPM: false,
      showPlaybackSpeed: false,
      showLoop: false,
      showDownload: false,
      showMarkers: false,
      markers: [],
      autoplay: false,
      onNextTrack: null,
      onPreviousTrack: null,
    }),
  );
  expect(mount.getAttribute('role')).toBe('group');
  expect(mount.getAttribute('aria-label')).toBe('Interview');
  expect(root.dataset.audioPlayerState).toBeUndefined();
  options.onLoad();
  expect(root.dataset.audioPlayerState).toBe('ready');
});

test('defaults to the mirror waveform and the native accessible name as its title', () => {
  const { root } = createPlayer();

  behavior.attach(root);

  expect(construct.mock.calls[0][1]).toEqual(
    expect.objectContaining({
      waveformStyle: 'mirror',
      showControls: true,
      showInfo: true,
      showTime: true,
      showHoverTime: true,
      title: 'Interview',
    }),
  );
});

test.each([
  {
    current: 'https://example.com/selected.ogg',
    sources: '<source src="/preferred.mp3" type="audio/mpeg">',
    expected: 'https://example.com/selected.ogg',
  },
  {
    current: '',
    sources:
      '<source src="/unknown.wav" type="audio/unknown"><source src="/typed.mp3" type="audio/mpeg"><source src="/untyped.mp3">',
    expected: '/typed.mp3',
  },
  {
    current: '',
    sources:
      '<source src="/unknown.wav" type="audio/unknown"><source src="/untyped.mp3"><source src="/typed.mp3" type="audio/mpeg">',
    expected: '/untyped.mp3',
  },
])('selects $expected as the first playable source', (testCase) => {
  const { root, audio } = createPlayer(testCase.sources);
  jest.spyOn(audio, 'currentSrc', 'get').mockReturnValue(testCase.current);

  behavior.attach(root);

  expect(construct.mock.calls[0][1].url).toBe(
    new URL(testCase.expected, document.baseURI).href,
  );
});

test('keeps the native player if no candidate is playable', () => {
  const { root, mount, audio } = createPlayer(
    '<source src="/unknown.wav" type="audio/unknown">',
  );

  behavior.attach(root);

  expect(construct).not.toHaveBeenCalled();
  expect(mount.firstElementChild).toBe(audio);
});

test.each([
  ['playing', 'paused', false],
  ['previously started', 'currentTime', 2],
])('keeps the native player if %s', (reason, property, value) => {
  const { root, mount, audio } = createPlayer();
  jest.spyOn(audio, property, 'get').mockReturnValue(value);

  behavior.attach(root);

  expect(construct).not.toHaveBeenCalled();
  expect(mount.firstElementChild).toBe(audio);
});

test('enhances once and restores the same native element on unload', () => {
  const { root, mount, audio } = createPlayer();
  const originalMarkup = mount.outerHTML;
  behavior.attach(root);
  behavior.attach(document);
  const player = construct.mock.results[0].value;
  construct.mock.calls[0][1].onLoad();

  expect(construct).toHaveBeenCalledTimes(1);
  expect(once.filter('emulsify-audio-player', root)).toEqual([root]);
  behavior.detach(root, {}, 'move');
  expect(player.destroy).not.toHaveBeenCalled();

  behavior.detach(root, {}, 'unload');

  expect(player.destroy).toHaveBeenCalledTimes(1);
  expect(mount.firstElementChild).toBe(audio);
  expect(mount.outerHTML).toBe(originalMarkup);
  expect(root.dataset.audioPlayerState).toBeUndefined();
  expect(once.filter('emulsify-audio-player', root)).toEqual([]);
  behavior.attach(root);
  expect(construct).toHaveBeenCalledTimes(2);
});

test('restores the native element when the constructor throws after changing the mount', () => {
  const { root, mount, audio } = createPlayer();
  const originalMarkup = mount.outerHTML;
  construct.mockImplementationOnce(() => {
    mount.classList.add('waveform-player');
    mount.tabIndex = -1;
    mount.replaceChildren();
    throw new Error('Waveform initialization failed');
  });

  behavior.attach(root);

  expect(mount.firstElementChild).toBe(audio);
  expect(mount.outerHTML).toBe(originalMarkup);
});

test('passes play and pause names as escaped text attached to their icons', () => {
  const { root } = createPlayer();
  root.dataset.audioPlayerPlayLabel = 'Play <clip> & listen';
  root.dataset.audioPlayerPauseLabel = 'Pause <clip> & keep your place';

  behavior.attach(root);
  const { playPauseLabel, playIcon, pauseIcon } = construct.mock.calls[0][1];
  const icon = document.createElement('div');

  expect(playPauseLabel).toBe('');
  icon.innerHTML = playIcon;
  expect(icon.querySelector('svg').getAttribute('aria-hidden')).toBe('true');
  expect(icon.querySelector('.visually-hidden').textContent).toBe(
    'Play <clip> & listen',
  );
  expect(icon.querySelector('clip')).toBeNull();
  icon.innerHTML = pauseIcon;
  expect(icon.querySelector('.visually-hidden').textContent).toBe(
    'Pause <clip> & keep your place',
  );
  expect(icon.querySelector('clip')).toBeNull();
});

test('starts muted and enables the localized volume controls', () => {
  const { root, audio } = createPlayer();
  audio.defaultMuted = true;
  root.dataset.audioPlayerMuteLabel = 'Mute the recording';
  root.dataset.audioPlayerVolumeLabel = 'Recording volume';

  behavior.attach(root);

  expect(construct.mock.calls[0][1]).toEqual(
    expect.objectContaining({
      showVolume: true,
      muteLabel: 'Mute the recording',
      volumeLabel: 'Recording volume',
    }),
  );
  expect(construct.mock.results[0].value.setMuted).toHaveBeenCalledWith(true);
});

test('keeps the native unmute button when the shared info row is off', () => {
  const { root, mount, audio } = createPlayer();
  audio.defaultMuted = true;
  root.dataset.audioPlayerShowInfo = 'false';

  behavior.attach(root);

  expect(construct).not.toHaveBeenCalled();
  expect(mount.firstElementChild).toBe(audio);
});

test('destroys a disconnected player before attaching to Storybook replacement markup', () => {
  const { root, mount, audio } = createPlayer();
  behavior.attach(root);
  const player = construct.mock.results[0].value;
  root.remove();
  const replacement = createPlayer();

  behavior.attach(replacement.root);

  expect(player.destroy).toHaveBeenCalledTimes(1);
  expect(mount.firstElementChild).toBe(audio);
  expect(once.filter('emulsify-audio-player', root)).toEqual([]);
  expect(construct).toHaveBeenCalledTimes(2);
});

test('redraws only waveforms inside a changed colorway', async () => {
  const { root } = createPlayer();
  const scope = document.createElement('div');
  document.body.append(scope);
  scope.append(root);
  scope.dataset.componentColorway = 'cast-iron light';
  const waveform =
    'var(--audio-player-waveform-color, var(--local-audio-player-waveform-color, currentColor))';
  const progress =
    'var(--audio-player-progress-color, var(--local-audio-player-progress-color, currentColor))';
  jest.spyOn(window, 'getComputedStyle').mockImplementation((probe) => {
    const dark =
      probe.parentElement.parentElement === scope &&
      scope.dataset.componentColorway === 'cast-iron dark';
    const colors = {
      [waveform]: dark ? 'white' : 'gray',
      [progress]: dark ? 'silver' : 'black',
    };
    return { color: colors[probe.style.color] };
  });

  const sibling = createPlayer();
  behavior.attach(root);
  behavior.attach(sibling.root);
  const neighbor = construct.mock.results[1].value;
  const player = construct.mock.results[0].value;
  expect(player.options.waveformColor).toBe('gray');
  expect(player.options.progressColor).toBe('black');
  expect(player.refreshTheme).not.toHaveBeenCalled();

  scope.dataset.componentColorway = 'cast-iron dark';
  await Promise.resolve();

  expect(player.options.waveformColor).toBe('white');
  expect(player.options.progressColor).toBe('silver');
  expect(player.refreshTheme).toHaveBeenCalledTimes(1);
  expect(neighbor.refreshTheme).not.toHaveBeenCalled();

  delete scope.dataset.componentColorway;
  await Promise.resolve();
  expect(player.options.waveformColor).toBe('gray');
  expect(player.refreshTheme).toHaveBeenCalledTimes(2);
  expect(neighbor.refreshTheme).not.toHaveBeenCalled();
});

test('leaves a transcript-only component intact', () => {
  const root = document.createElement('div');
  root.className = 'js-audio-player';
  root.innerHTML = '<a href="#transcript">Read the transcript</a>';
  document.body.append(root);
  const transcript = root.firstElementChild;

  behavior.attach(root);

  expect(construct).not.toHaveBeenCalled();
  expect(root.firstElementChild).toBe(transcript);
});
