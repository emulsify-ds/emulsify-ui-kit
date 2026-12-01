/**
 * @file Enhances .js-video with optional foreground and background controls.
 *
 * Drupal.behaviors.emulsifyVideo uses the emulsify-video once key. Activation
 * of .js-video__play reveals .js-video__media, dismisses .js-video__placeholder
 * via data-video-dismissed, and moves focus to the media or .js-video__player.
 * .js-video__toggle controls playback according to data-video-autoplay and
 * data-video-decorative, reading data-video-play-label and data-video-pause-label
 * for its name. data-video-playing reflects background playback for styling.
 * Unload detaches listeners and restores native controls and placeholder state.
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

/**
 * Finds the provider frame when an embed uses a same-origin wrapper.
 *
 * @param {HTMLIFrameElement} iframe - The iframe rendered by the component.
 * @returns {HTMLIFrameElement} The provider frame, or the component's frame.
 */
function playableFrame(iframe) {
  try {
    // The caller's wrapper document has no kit hooks on the provider iframe.
    return iframe.contentDocument?.getElementsByTagName('iframe')[0] ?? iframe;
  } catch {
    // Cross-origin frames keep their own document out of reach.
    return iframe;
  }
}

/**
 * Adds autoplay permission while preserving the frame's existing directives.
 *
 * @param {HTMLIFrameElement} iframe - Embed that will play after activation.
 * @returns {Function} Restores the original permission attribute.
 */
function allowAutoplay(iframe) {
  const original = iframe.getAttribute('allow');
  const permissions = (original ?? '')
    .split(';')
    .map(
      /**
       * Removes spaces around a permissions-policy directive.
       *
       * @param {string} directive - Permission extracted from the iframe.
       * @returns {string} Directive without surrounding spaces.
       */
      (directive) => directive.trim(),
    )
    .filter(Boolean);
  const alreadyAllowed = permissions.some(
    /**
     * Checks whether the caller specified a policy for autoplay.
     *
     * @param {string} directive - One permissions-policy directive.
     * @returns {boolean} Whether the directive is for autoplay.
     */
    (directive) => /^autoplay(?:\s|$)/u.test(directive),
  );
  if (!alreadyAllowed) {
    iframe.setAttribute('allow', [...permissions, 'autoplay'].join('; '));
  }

  /**
   * Returns the frame's policy to its state before enhancement.
   */
  return () => {
    if (alreadyAllowed) return;
    if (original === null) iframe.removeAttribute('allow');
    else iframe.setAttribute('allow', original);
  };
}

/**
 * Reloads the provider with autoplay after a user gesture.
 *
 * @param {HTMLIFrameElement} iframe - The component's iframe.
 * @param {HTMLIFrameElement} provider - The frame that owns the playback URL.
 * @returns {Function|undefined} Restores the original source and permissions.
 */
function playEmbed(iframe, provider) {
  const original = provider.getAttribute('src');
  if (!original) return;

  let url;
  try {
    // A relative provider URL belongs to the wrapper's document.
    url = new URL(original, provider.ownerDocument.baseURI);
  } catch {
    return;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  const restoreOuter = allowAutoplay(iframe);
  const restoreInner = provider === iframe ? null : allowAutoplay(provider);
  url.searchParams.set('autoplay', '1');
  provider.setAttribute('src', url.href);

  /**
   * Releases the activated embed so it can be attached again.
   */
  return () => {
    if (provider.getAttribute('src') === url.href) {
      provider.setAttribute('src', original);
    }
    restoreOuter();
    restoreInner?.();
  };
}

/**
 * Focuses the revealed media before its activation button is disabled.
 *
 * @param {HTMLVideoElement|HTMLIFrameElement} media - Player to receive focus.
 * @param {HTMLElement} player - Focusable wrapper if the media cannot focus.
 */
function focusMedia(media, player) {
  media.focus({ preventScroll: true });
  if (media.ownerDocument.activeElement !== media) {
    player.focus({ preventScroll: true });
  }
}

/**
 * Restores native playback controls and access to the media.
 *
 * @param {HTMLVideoElement} media - The native video.
 */
function showNativeControls(media) {
  media.removeAttribute('aria-hidden');
  media.controls = true;
}

/**
 * Starts playback and makes native controls available if it is rejected.
 *
 * @param {HTMLVideoElement} media - The native video.
 * @param {AbortSignal} signal - Attachment lifetime.
 * @returns {Promise<void>} Settles after playback starts or controls are restored.
 */
async function playNative(media, signal) {
  try {
    await media.play();
  } catch {
    // A pending play request can settle after the wrapper was detached.
    if (!signal.aborted) showNativeControls(media);
  }
}

/**
 * Shows the optional placeholder and wires its activation to the player.
 *
 * @param {Element} wrapper - The video component root.
 * @param {HTMLVideoElement|HTMLIFrameElement} media - The underlying media.
 * @param {AbortSignal} signal - Attachment lifetime.
 * @returns {Function|undefined} Restores the unenhanced placeholder.
 */
function enhancePlaceholder(wrapper, media, signal) {
  const player = wrapper.querySelector('.js-video__player');
  const placeholder = wrapper.querySelector('.js-video__placeholder');
  const button = placeholder?.querySelector('.js-video__play');
  if (!player || !button) return;

  // Keep the covered player out of the tab order while its overlay is visible.
  media.setAttribute('inert', '');
  placeholder.hidden = false;
  let restoreEmbed;

  button.addEventListener(
    'click',
    /**
     * Reveals and focuses the player within this user activation.
     */
    () => {
      media.removeAttribute('inert');
      if (media instanceof HTMLVideoElement) {
        playNative(media, signal);
        focusMedia(media, player);
      } else {
        const provider = playableFrame(media);
        restoreEmbed = playEmbed(media, provider);
        focusMedia(provider, player);
      }
      // Moving focus first avoids returning it to the page body.
      button.disabled = true;
      placeholder.setAttribute('data-video-dismissed', '');
    },
    { once: true, signal },
  );

  /**
   * Restores the server-rendered player for unload or reattachment.
   */
  return () => {
    placeholder.hidden = true;
    button.disabled = false;
    placeholder.removeAttribute('data-video-dismissed');
    media.removeAttribute('inert');
    restoreEmbed?.();
  };
}

/**
 * Adds motion-aware playback and a toggle for native background video.
 *
 * @param {Element} wrapper - The video component root.
 * @param {HTMLVideoElement} media - The native video.
 * @param {AbortSignal} signal - Attachment lifetime.
 * @returns {Function|undefined} Restores native background controls.
 */
function enhanceBackground(wrapper, media, signal) {
  const button = wrapper.querySelector('.js-video__toggle');
  if (!button) return;

  /**
   * Keeps the toggle name and styling in sync with actual playback.
   */
  function update() {
    const playing = !media.paused && !media.ended;
    wrapper.toggleAttribute('data-video-playing', playing);
    button.textContent = playing
      ? button.dataset.videoPauseLabel
      : button.dataset.videoPlayLabel;
  }

  for (const event of ['play', 'pause', 'ended']) {
    media.addEventListener(event, update, { signal });
  }
  button.addEventListener(
    'click',
    /**
     * Toggles playback through the same control for pointer and keyboard users.
     */
    () => {
      if (media.paused) playNative(media, signal);
      else media.pause();
    },
    { signal },
  );
  button.hidden = false;
  update();

  if (wrapper.dataset.videoAutoplay === 'true') {
    media.controls = false;
    if (wrapper.dataset.videoDecorative === 'true') {
      media.setAttribute('aria-hidden', 'true');
    }
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    motion.addEventListener(
      'change',
      /**
       * Stops automatic motion when reduced motion is requested.
       *
       * @param {MediaQueryListEvent} event - Updated motion preference.
       */
      (event) => {
        if (event.matches) media.pause();
      },
      { signal },
    );
    if (!motion.matches) playNative(media, signal);
  }

  /**
   * Hides the extra toggle and returns control to the native player.
   */
  return () => {
    button.hidden = true;
    showNativeControls(media);
    wrapper.removeAttribute('data-video-playing');
  };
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
        if (
          !(media instanceof HTMLVideoElement) &&
          !(media instanceof HTMLIFrameElement)
        ) {
          return;
        }

        const controller = new AbortController();
        const { signal } = controller;
        const restorePlaceholder = enhancePlaceholder(wrapper, media, signal);
        const restoreBackground =
          media instanceof HTMLVideoElement
            ? enhanceBackground(wrapper, media, signal)
            : null;
        subscriptions.set(
          wrapper,
          /**
           * Restores native playback controls and removes the active listeners.
           */
          () => {
            controller.abort();
            restorePlaceholder?.();
            restoreBackground?.();
          },
        );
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
