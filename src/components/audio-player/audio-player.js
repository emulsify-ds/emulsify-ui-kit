/**
 * @file Enhances .js-audio-player with a colorway-aware waveform and native fallback.
 *
 * Drupal.behaviors.emulsifyAudioPlayer uses the emulsify-audio-player once key
 * to upgrade each .js-audio-player__waveform mount. It gets playback preferences
 * and the selected URL from .js-audio-player__audio and .js-audio-player__source,
 * and reads data-audio-player-* options from the root. Changes to a parent
 * Container's data-component-colorway repaint the waveform. The library handles
 * keyboard seeking and playback. Its visible icon supplies the current button
 * name, and the enhanced group keeps the native player's accessible name.
 * Detach and Storybook rerenders destroy the library's off-screen audio.
 */

import WaveformPlayer from '@arraypress/waveform-player/no-autoinit';

const playerSelector = '.js-audio-player';
const behaviorId = 'emulsify-audio-player';
const cleanups = new WeakMap();
const enhancedRoots = new Set();

/**
 * Finds audio player roots in the attachment or removal context.
 *
 * @param {Document|DocumentFragment|Element} context - Root of the Drupal update.
 * @returns {Element[]} Player roots, including the context when it matches.
 */
function rootsIn(context) {
  const roots = [...context.querySelectorAll(playerSelector)];
  if (context.matches?.(playerSelector)) roots.unshift(context);
  return roots;
}

/**
 * Selects the browser's current source or the first playable candidate.
 *
 * @param {HTMLAudioElement} audio - The native fallback player.
 * @returns {string} Selected URL, or an empty string if no source is usable.
 */
function playableSource(audio) {
  if (audio.currentSrc) return audio.currentSrc;

  for (const source of audio.querySelectorAll('.js-audio-player__source')) {
    if (source.src && (!source.type || audio.canPlayType(source.type))) {
      return source.src;
    }
  }
  return '';
}

/**
 * Creates a decorative icon with the accessible name for its playback state.
 *
 * @param {string} path - Fixed SVG path for the play or pause symbol.
 * @param {string} label - Localized action name from the component prop.
 * @returns {string} Icon markup with the name serialized as text.
 */
function namedIcon(path, label) {
  const name = document.createElement('span');
  name.className = 'visually-hidden';
  // The icon option accepts HTML. Serialize the label as text before passing it.
  name.textContent = label;
  return `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><path d="${path}"/></svg>${name.outerHTML}`;
}

/**
 * Resolves the component's inherited color hooks for the canvas.
 *
 * @param {Element} root - Component inside the active colorway scope.
 * @returns {{waveformColor: string, progressColor: string}} Canvas color values.
 */
function canvasColors(root) {
  const probe = root.ownerDocument.createElement('span');
  probe.hidden = true;
  root.append(probe);

  // CSS variables resolve on an element in the colorway scope. The canvas
  // accepts the resulting color strings, including colors from color-mix().
  probe.style.color =
    'var(--audio-player-waveform-color, var(--local-audio-player-waveform-color, currentColor))';
  const waveformColor = window.getComputedStyle(probe).color;
  probe.style.color =
    'var(--audio-player-progress-color, var(--local-audio-player-progress-color, currentColor))';
  const progressColor = window.getComputedStyle(probe).color;
  probe.remove();
  return { waveformColor, progressColor };
}

/**
 * Repaint players inside a changed Container, including when a scope is removed.
 *
 * @param {MutationRecord[]} changes - Container colorway changes in this document.
 */
function refreshColors(changes) {
  for (const root of enhancedRoots) {
    if (
      !root.isConnected ||
      !changes.some(
        /**
         * Check whether this Container supplies colors to the player.
         * @param {MutationRecord} change - An observed attribute mutation.
         * @returns {boolean} Whether the player is inside the changed Container.
         */
        ({ target }) => target.contains(root),
      )
    )
      continue;
    const { player } = cleanups.get(root);
    Object.assign(player.options, canvasColors(root));
    player.refreshTheme();
  }
}

const colorwayObserver = new MutationObserver(refreshColors);

/**
 * Releases the enhancement and allows the root to attach again later.
 *
 * @param {Element} root - Component being detached or replaced.
 */
function release(root) {
  const cleanup = cleanups.get(root);
  if (cleanup) {
    cleanup.player.destroy();
    cleanup.restoreNative();
    cleanups.delete(root);
    enhancedRoots.delete(root);
    if (!enhancedRoots.size) colorwayObserver.disconnect();
  }
  once.remove(behaviorId, root);
}

/**
 * Upgrades a native player while preserving its markup for restoration.
 *
 * @param {Element} root - Audio player wrapper marked by once().
 */
function enhance(root) {
  const mount = root.querySelector('.js-audio-player__waveform');
  const audio = root.querySelector('.js-audio-player__audio');
  if (!mount || !audio) return;

  // Keep any playback the listener started while scripts were loading.
  if (!audio.paused || audio.currentTime > 0) return;

  const { dataset } = root;
  const showInfo = dataset.audioPlayerShowInfo !== 'false';
  const muted = audio.defaultMuted || audio.muted;
  // The mute control lives in the info row. Keep a usable unmute control.
  if (muted && !showInfo) return;
  const url = playableSource(audio);
  if (!url) return;

  const mountClasses = mount.className;
  const label = audio.getAttribute('aria-label') || 'Audio player';

  /**
   * Restores the original native element and removes the enhanced state.
   */
  function restoreNative() {
    mount.className = mountClasses;
    mount.removeAttribute('tabindex');
    mount.removeAttribute('role');
    mount.removeAttribute('aria-label');
    mount.replaceChildren(audio);
    delete dataset.audioPlayerState;
  }

  let player;
  try {
    // The mount has no package-specific settings. The component owns the
    // enabled controls, localized labels and colorway colors.
    player = new WaveformPlayer(mount, {
      url,
      waveformStyle: dataset.audioPlayerWaveformStyle || 'mirror',
      showControls: dataset.audioPlayerShowPlayButton !== 'false',
      showInfo,
      showTime: dataset.audioPlayerShowTime !== 'false',
      showHoverTime: dataset.audioPlayerShowHoverTime !== 'false',
      title: dataset.audioPlayerTitle || label,
      artist: dataset.audioPlayerArtist,
      seekLabel: dataset.audioPlayerSeekLabel || 'Seek',
      seekValueText: dataset.audioPlayerSeekValueLabel || '%1$s of %2$s',
      errorText: dataset.audioPlayerErrorText || 'Unable to load audio',
      muteLabel: dataset.audioPlayerMuteLabel || 'Mute',
      volumeLabel: dataset.audioPlayerVolumeLabel || 'Volume',
      // The library hides the inactive icon. Let the visible icon name the
      // button so the name changes from Play to Pause with its state.
      playPauseLabel: '',
      playIcon: namedIcon(
        'M8 5v14l11-7z',
        dataset.audioPlayerPlayLabel || 'Play',
      ),
      pauseIcon: namedIcon(
        'M6 5h4v14H6z M14 5h4v14h-4z',
        dataset.audioPlayerPauseLabel || 'Pause',
      ),
      lazy: true,
      preload: audio.preload,
      loop: audio.loop,
      showVolume: muted,
      showBPM: false,
      showPlaybackSpeed: false,
      showLoop: false,
      showDownload: false,
      showMarkers: false,
      markers: [],
      autoplay: false,
      onNextTrack: null,
      onPreviousTrack: null,
      ...canvasColors(root),
      /**
       * Signals to snapshots that the track's waveform has been drawn.
       */
      onLoad() {
        dataset.audioPlayerState = 'ready';
      },
    });
  } catch {
    // Construction can throw after the library has replaced the native audio.
    restoreNative();
    return;
  }

  if (muted) player.setMuted(true);
  mount.setAttribute('role', 'group');
  mount.setAttribute('aria-label', label);
  cleanups.set(root, { player, restoreNative });
  enhancedRoots.add(root);
  if (enhancedRoots.size === 1) {
    colorwayObserver.observe(root.ownerDocument.documentElement, {
      attributes: true,
      attributeFilter: ['data-component-colorway'],
      subtree: true,
    });
  }
}

Drupal.behaviors.emulsifyAudioPlayer = {
  /**
   * Enhances native players and releases detached Storybook instances.
   *
   * @param {Document|DocumentFragment|Element} context - Newly available markup.
   */
  attach(context) {
    // Storybook calls attach without detach on rerenders. Discarding the
    // enhanced markup alone would leave the library's audio playing.
    for (const root of enhancedRoots) {
      if (!root.isConnected) release(root);
    }
    once(behaviorId, rootsIn(context)).forEach(enhance);
  },

  /**
   * Stops and restores players that are being removed.
   *
   * @param {Document|DocumentFragment|Element} context - Root being detached.
   * @param {object} settings - Settings supplied by the Drupal lifecycle.
   * @param {string} trigger - Reason for detaching the behavior.
   */
  detach(context, settings, trigger) {
    // Moves preserve an active listener's playback.
    if (trigger === 'unload') rootsIn(context).forEach(release);
  },
};
