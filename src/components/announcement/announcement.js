/**
 * @file Dismisses whole .js-announcement sections with native buttons.
 * Drupal.behaviors uses the emulsify-announcement-dismiss once key to reveal
 * .js-announcement__dismiss controls and bind Enter, Space, and pointer
 * activation through native clicks. Dismissal hides the section from the
 * page and moves focus to an available control. The data-announcement-id and
 * data-announcement-remember-dismissal attributes opt in to storage.
 * Sections with data-announcement-type="emergency" stay visible. Unload
 * releases each button.
 */

Drupal.behaviors.emulsifyAnnouncement =
  /**
   * Shares the dismissal handler across attach and detach.
   *
   * @returns {object} Drupal lifecycle hooks for dismissible announcements.
   */
  (() => {
    const dismissSelector = '.js-announcement__dismiss';
    const exits = new WeakMap();
    const behaviorId = 'emulsify-announcement-dismiss';

    /**
     * Finds dismiss buttons targeted by a Drupal lifecycle pass.
     *
     * @param {Document|DocumentFragment|Element} context - Attachment or unload scope.
     * @returns {HTMLButtonElement[]} Matching buttons, including the context itself.
     */
    function buttonsIn(context) {
      const buttons = [...context.querySelectorAll(dismissSelector)];
      // AJAX can supply the dismiss button itself as the context.
      if (context.matches?.(dismissSelector)) buttons.unshift(context);
      return buttons;
    }

    /**
     * Tries to move keyboard focus to a candidate control.
     *
     * @param {HTMLElement} candidate - Potential destination outside the dismissed section.
     * @returns {boolean} Whether the browser accepted focus on the candidate.
     */
    function focusCandidate(candidate) {
      // Some native keyboard targets do not report a nonnegative tabIndex.
      const editable = candidate.getAttribute('contenteditable')?.toLowerCase();
      const defaultTabStop =
        !candidate.hasAttribute('tabindex') &&
        (candidate.localName === 'summary' ||
          candidate.controls === true ||
          ['', 'true', 'plaintext-only'].includes(editable));
      if (
        candidate.disabled ||
        (!defaultTabStop && !(candidate.tabIndex >= 0))
      ) {
        return false;
      }

      for (let element = candidate; element; element = element.parentElement) {
        if (
          element.hasAttribute('hidden') ||
          element.hasAttribute('inert') ||
          element.getAttribute('aria-disabled') === 'true'
        ) {
          return false;
        }
      }

      // Native focus respects disabled fieldsets, CSS visibility and modal boundaries.
      candidate.focus?.();
      return candidate.ownerDocument.activeElement === candidate;
    }

    /**
     * Checks remembered dismissal or records it when the visitor dismisses.
     *
     * @param {HTMLElement} announcement - Section configured for dismissal.
     * @param {boolean} [write] - Whether to record dismissal instead of reading it.
     * @returns {boolean} Whether storage remembers the dismissal or the click can hide the section.
     */
    function dismissalMemory(announcement, write = false) {
      const { announcementId: id, announcementRememberDismissal: mode } =
        announcement.dataset;
      if (!id || (mode !== 'session' && mode !== 'local')) return write;

      try {
        const storage =
          announcement.ownerDocument.defaultView[`${mode}Storage`];
        const key = `emulsify-announcement:${id}`;
        if (!write) return storage.getItem(key) === 'true';
        storage.setItem(key, 'true');
        return true;
      } catch {
        return false;
      }
    }

    /**
     * Removes the announcement and restores the reader's place in the page.
     *
     * @param {MouseEvent} event - Native click from the dismiss button.
     */
    function dismissAnnouncement(event) {
      const announcement = event.currentTarget.closest('.js-announcement');
      if (
        !announcement ||
        announcement.hidden ||
        announcement.inert ||
        announcement.dataset.announcementType === 'emergency' ||
        !dismissalMemory(announcement, true)
      )
        return;
      // Keep this exact node for the exit, even if AJAX replaces the section.
      announcement.style.setProperty(
        '--local-announcement-size',
        `${announcement.offsetHeight}px`,
      );
      announcement.inert = true;
      announcement.classList.add('is-dismissing');
      const fade = announcement.getAnimations?.().find(
        /**
         * Wait only for the section's own fade, never child animations.
         *
         * @param {Animation} effect - Active effect on the section.
         * @returns {boolean} Whether this is the dismissal fade.
         */
        (effect) => effect.transitionProperty === 'opacity',
      );

      /** Ignore a stale completion after Drupal recycles the section. */
      function finish() {
        if (fade && exits.get(announcement) !== fade) return;
        exits.delete(announcement);
        announcement.hidden = true;
        announcement.remove();
      }

      if (fade) {
        exits.set(announcement, fade);
        fade.finished.then(finish, finish);
      }
      if (announcement.isConnected) restoreFocus(announcement);
      if (!fade) finish();
    }

    /**
     * Move focus while the section still has a position in document order.
     *
     * @param {HTMLElement} announcement - The now inert section.
     */
    function restoreFocus(announcement) {
      const before = [];
      const candidates = [
        ...announcement.ownerDocument.body.getElementsByTagName('*'),
      ];
      for (const candidate of candidates) {
        if (announcement.contains(candidate)) continue;

        // Resume reading immediately after this section when a control follows.
        if (
          announcement.compareDocumentPosition(candidate) &
          Node.DOCUMENT_POSITION_FOLLOWING
        ) {
          if (focusCandidate(candidate)) return;
        } else {
          before.push(candidate);
        }
      }

      // At the end of the page, try earlier controls from nearest to farthest.
      before.reverse().some(focusCandidate);
    }

    return {
      /**
       * Reveals each dismiss button after wiring its native click handler.
       *
       * @param {Document|DocumentFragment|Element} context - Current attachment scope.
       */
      attach(context) {
        for (const button of once(behaviorId, buttonsIn(context))) {
          const announcement = button.closest('.js-announcement');
          if (
            !announcement ||
            announcement.dataset.announcementType === 'emergency'
          ) {
            continue;
          }
          if (dismissalMemory(announcement)) {
            announcement.hidden = true;
            continue;
          }
          button.addEventListener('click', dismissAnnouncement);
          button.hidden = false;
        }
      },

      /**
       * Restores dismiss buttons to their unenhanced state on unload.
       *
       * @param {Document|DocumentFragment|Element} context - Scope being detached.
       * @param {object} settings - Settings passed to this lifecycle hook.
       * @param {string} trigger - Drupal's detach reason.
       */
      detach(context, settings, trigger) {
        if (trigger !== 'unload') return;

        // Clearing the once key allows Ajax to reattach recycled markup.
        for (const button of once.remove(behaviorId, buttonsIn(context))) {
          const section = button.closest('.js-announcement');
          if (section?.classList.contains('is-dismissing')) {
            exits.delete(section);
            section.inert = false;
            section.classList.remove('is-dismissing');
            section.style.removeProperty('--local-announcement-size');
          }
          button.removeEventListener('click', dismissAnnouncement);
          button.hidden = true;
        }
      },
    };
  })();
