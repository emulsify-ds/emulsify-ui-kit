/**
 * @file Enhances .js-code blocks with copy and height controls.
 * Drupal.behaviors.emulsifyCode uses the emulsify-code once key. The copy
 * button targets .js-code__source and reports clipboard results in
 * .js-code__status. The .js-code__toggle controls the height of
 * .js-code__pre while preserving native keyboard scrolling. Unload releases
 * listeners, resize observers, and pending feedback for .js-code__toolbar.
 */

const selector = '.js-code';
const onceKey = 'emulsify-code';
const cleanups = new WeakMap();
let targetCount = 0;

/**
 * Finds code wrappers inside or at the attachment context.
 *
 * @param {Document|DocumentFragment|Element} context - Current Drupal context.
 * @returns {Element[]} Code wrappers to process.
 */
function blocksIn(context) {
  const blocks = [...context.querySelectorAll(selector)];
  if (context.matches?.(selector)) blocks.unshift(context);
  return blocks;
}

/**
 * Makes an element referenceable when its wrapper has no supplied ID.
 *
 * @param {HTMLElement} element - Source or scrolling region to identify.
 * @returns {string} The target's stable ID for this instance.
 */
function targetId(element) {
  if (element.id) return element.id;
  const { ownerDocument } = element;
  let id;
  do {
    targetCount += 1;
    id = `emulsify-code-${targetCount}`;
  } while (ownerDocument.getElementById(id));
  element.id = id;
  return id;
}

/**
 * Writes the exact snippet and reports each attempt's result.
 *
 * @param {HTMLButtonElement} button - Button that copies the source.
 * @param {HTMLElement} source - Code whose text is copied.
 * @param {HTMLElement} status - Visible feedback and live region.
 * @param {AbortSignal} signal - Lifetime of the code instance.
 * @returns {function(): void} Removes feedback and cancels its timeout.
 */
function enableCopy(button, source, status, signal) {
  const view = source.ownerDocument.defaultView;
  let feedbackTimer;
  let attempt = 0;
  let lastFeedback = '';

  /**
   * Returns the button and bubble to their initial presentation.
   */
  function clearFeedback() {
    view.clearTimeout(feedbackTimer);
    status.textContent = '';
    delete button.dataset.codeCopyState;
  }

  /**
   * Copies the text and shows the latest result without moving focus.
   *
   * @returns {Promise<void>} Resolves when clipboard feedback is updated.
   */
  async function copy() {
    attempt += 1;
    const current = attempt;
    let copied;
    try {
      await view.navigator.clipboard.writeText(source.textContent);
      copied = true;
    } catch {
      copied = false;
    }
    if (signal.aborted || current !== attempt) return;

    const label = copied
      ? button.dataset.codeCopiedLabel
      : button.dataset.codeCopyFailedLabel;
    // VoiceOver can skip repeating the last announced message.
    lastFeedback = lastFeedback === label ? `${label}\u00a0` : label;
    clearFeedback();
    button.dataset.codeCopyState = copied ? 'copied' : 'failed';
    status.textContent = lastFeedback;
    feedbackTimer = view.setTimeout(clearFeedback, 2500);
  }

  button.setAttribute('commandfor', targetId(source));
  if ('CommandEvent' in view) {
    source.addEventListener(
      'command',
      /**
       * Handles custom commands sent to the source by its button.
       *
       * @param {CommandEvent} event - The browser's command event.
       */
      (event) => {
        if (event.command === '--copy' && event.source === button) void copy();
      },
      { signal },
    );
  } else {
    button.addEventListener(
      'click',
      /**
       * Copies from the same source on browsers without Invoker Commands.
       *
       * @param {MouseEvent} event - Pointer or keyboard activation.
       */
      (event) => {
        if (!event.defaultPrevented) void copy();
      },
      { signal },
    );
  }

  return clearFeedback;
}

/**
 * Enhances one sample and keeps its toolbar available while controls apply.
 *
 * @param {HTMLElement} block - The code sample's component wrapper.
 */
function enhance(block) {
  const toolbar = block.querySelector('.js-code__toolbar');
  if (!toolbar) return;

  const { ownerDocument } = block;
  const view = ownerDocument.defaultView;
  const controller = new view.AbortController();
  const { signal } = controller;
  const pre = block.querySelector('.js-code__pre');
  const source = block.querySelector('.js-code__source');
  const button = toolbar.querySelector('.js-code__copy');
  const status = toolbar.querySelector('.js-code__status');
  const toggle = toolbar.querySelector('.js-code__toggle');
  const clearFeedback = button && enableCopy(button, source, status, signal);
  let observer;

  /**
   * Hides the toggle when the collapsed code fits in its scrolling region.
   */
  function updateToolbar() {
    if (toggle) {
      const expanded = pre.hasAttribute('data-code-expanded');
      const needsToggle = expanded || pre.scrollHeight > pre.clientHeight;
      if (!needsToggle && ownerDocument.activeElement === toggle)
        pre.focus({ preventScroll: true });
      toggle.hidden = !needsToggle;
    }
    toolbar.hidden = !button && (!toggle || toggle.hidden);
  }

  /**
   * Removes or restores the height limit without hiding the code region.
   */
  function toggleHeight() {
    const expanded = pre.toggleAttribute('data-code-expanded');
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.textContent = expanded
      ? toggle.dataset.codeCollapseLabel
      : toggle.dataset.codeExpandLabel;
    updateToolbar();
  }

  if (toggle) {
    toggle.setAttribute('aria-controls', targetId(pre));
    toggle.addEventListener('click', toggleHeight, { signal });
    if (view.ResizeObserver) {
      observer = new view.ResizeObserver(updateToolbar);
      observer.observe(pre);
      observer.observe(source);
    } else {
      view.addEventListener('resize', updateToolbar, { signal });
    }
  }

  updateToolbar();
  cleanups.set(
    block,
    /**
     * Restores the unenhanced state before an unloaded block is reinserted.
     */
    () => {
      controller.abort();
      observer?.disconnect();
      clearFeedback?.();
      toolbar.hidden = true;
      if (toggle) {
        pre.removeAttribute('data-code-expanded');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.textContent = toggle.dataset.codeExpandLabel;
        toggle.hidden = true;
      }
    },
  );
}

Drupal.behaviors.emulsifyCode = {
  /**
   * Adds the applicable controls to initial and AJAX-inserted code blocks.
   *
   * @param {Document|DocumentFragment|Element} context - Scope to enhance.
   */
  attach(context) {
    once(onceKey, blocksIn(context)).forEach(enhance);
  },

  /**
   * Removes per-instance listeners, timers, and once markers on unload.
   *
   * @param {Document|DocumentFragment|Element} context - Scope being removed.
   * @param {object} settings - Drupal's lifecycle settings.
   * @param {string} trigger - Reason for detaching the behavior.
   */
  detach(context, settings, trigger) {
    if (trigger !== 'unload') return;

    for (const block of once.remove(onceKey, blocksIn(context))) {
      cleanups.get(block)?.();
      cleanups.delete(block);
    }
  },
};
