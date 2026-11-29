/**
 * @file Enhances .js-video with controls for .js-video__media and .js-video__play.
 *
 * Drupal.behaviors.emulsifyVideo uses the emulsify-video once key for each
 * wrapper. Native control or button activation serves keyboard users.
 * data-video-autoplay and data-video-decorative determine native controls and
 * aria-hidden. The button reads data-video-play-label and data-video-pause-label,
 * and data-video-playing reflects actual playback for styling.
 */

const videoSelector = '.js-video';
const behaviorId = 'emulsify-video';
const subscriptions = new WeakMap();

/**
 * Finds video wrappers in the attachment or removal context.
 *
 * @param {Document|DocumentFragment|Element} context - Root of the Drupal update.
 * @returns {Element[]} Video wrappers, including the context when it matches.
 */
function videosIn(context) {
  const videos = [...context.querySelectorAll(videoSelector)];
  // An Ajax fragment may be the video wrapper itself.
  if (context.matches?.(videoSelector)) videos.unshift(context);
  return videos;
}

Drupal.behaviors.emulsifyVideo = {
  /**
   * Adds the custom playback control and subscribes to changes in playback.
   *
   * @param {Document|DocumentFragment|Element} context - Newly available markup.
   */
  attach(context) {
    once(behaviorId, videosIn(context)).forEach(
      /**
       * Enhances one wrapper for the lifetime of its current attachment.
       *
       * @param {Element} wrapper - Video wrapper marked by once().
       */
      (wrapper) => {
        const media = wrapper.querySelector('.js-video__media');
        const button = wrapper.querySelector('.js-video__play');
        if (!media || !button) return;

        const controller = new AbortController();
        const { signal } = controller;
        /**
         * Makes the native player's controls available to all users.
         */
        const showNativeControls = () => {
          media.removeAttribute('aria-hidden');
          media.controls = true;
        };
        subscriptions.set(
          wrapper,
          /**
           * Restores native playback controls and removes the active listeners.
           */
          () => {
            controller.abort();
            button.hidden = true;
            showNativeControls();
            wrapper.removeAttribute('data-video-playing');
          },
        );

        /**
         * Keeps the button's accessible name in sync with real playback.
         */
        const update = () => {
          const playing = !media.paused && !media.ended;
          wrapper.toggleAttribute('data-video-playing', playing);
          button.textContent = playing
            ? button.dataset.videoPauseLabel
            : button.dataset.videoPlayLabel;
        };
        /**
         * Starts playback and makes the native controls available on failure.
         */
        const play = () => {
          media.play().catch(
            /**
             * Restores controls when the browser rejects the playback request.
             */
            () => {
              // A pending play request can settle after the wrapper was detached.
              if (signal.aborted) return;
              showNativeControls();
              update();
            },
          );
        };

        ['play', 'pause', 'ended'].forEach(
          /**
           * Keeps keyboard and native player actions reflected in the custom control.
           *
           * @param {string} event - Name of a playback state change.
           */
          (event) => {
            media.addEventListener(event, update, { signal });
          },
        );
        button.addEventListener(
          'click',
          /**
           * Toggles playback for any native button activation.
           *
           * @returns {void} The selected action runs through the media element.
           */
          () => (media.paused ? play() : media.pause()),
          { signal },
        );
        button.hidden = false;
        update();

        // Only background playback takes over the native controls.
        if (wrapper.dataset.videoAutoplay === 'true') {
          media.controls = false;
          if (wrapper.dataset.videoDecorative === 'true') {
            media.setAttribute('aria-hidden', 'true');
          }
          const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
          motion.addEventListener(
            'change',
            /**
             * Stops moving content when the reduced-motion preference turns on.
             *
             * @param {MediaQueryListEvent} event - Updated reduced-motion match.
             */
            (event) => {
              if (event.matches) media.pause();
            },
            { signal },
          );
          // Respect the preference before the first automatic play attempt.
          if (!motion.matches) play();
        }
      },
    );
  },

  /**
   * Unsubscribes removed videos and releases their once keys for reattachment.
   *
   * @param {Document|DocumentFragment|Element} context - Root being detached.
   * @param {object} settings - Settings supplied by the Drupal lifecycle.
   * @param {string} trigger - Reason for detaching the behavior.
   */
  detach(context, settings, trigger) {
    // Moves keep the existing listeners and playback state.
    if (trigger !== 'unload') return;

    once.remove(behaviorId, videosIn(context)).forEach(
      /**
       * Runs and releases the cleanup associated with one removed wrapper.
       *
       * @param {Element} wrapper - Previously enhanced video wrapper.
       */
      (wrapper) => {
        subscriptions.get(wrapper)?.();
        subscriptions.delete(wrapper);
      },
    );
  },
};
