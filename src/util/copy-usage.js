/**
 * @file Copies token usage from enabled .js-copy-trigger buttons in Storybook.
 * Reads data-usage on click, including native keyboard activation, and reports
 * the result through one polite status region per preview document.
 */

const triggerSelector =
  'button.js-copy-trigger[data-usage]:not(:disabled, [aria-disabled="true"])';
const toastId = 'storybook-copy-status';

/**
 * Copy text with a temporary selection when the Clipboard API is unavailable.
 *
 * @param {string} text - Token usage to copy verbatim.
 * @returns {boolean} Whether the selection-based copy command succeeded.
 */
function copyWithSelection(text) {
  const focused = document.activeElement;
  const field = document.createElement('textarea');
  field.value = text;
  field.readOnly = true;
  field.tabIndex = -1;
  field.style.position = 'fixed';
  field.style.opacity = '0';
  document.body.append(field);

  try {
    // A temporary selection avoids replacing text in the caller's controls.
    field.focus({ preventScroll: true });
    field.select();
    return document.execCommand?.('copy') ?? false;
  } catch {
    return false;
  } finally {
    // Restore keyboard focus even when the browser denies the copy request.
    field.remove();
    focused?.focus?.({ preventScroll: true });
  }
}

/**
 * Copy usage with the native Clipboard API or the selection fallback.
 *
 * @param {string} text - Token usage supplied by the clicked button.
 * @returns {Promise<boolean>} Whether either copy method succeeded.
 */
async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall back when clipboard permissions are unavailable.
    }
  }

  return copyWithSelection(text);
}

/**
 * Install the shared copy status and delegated click listener for this preview.
 */
function installCopyUsage() {
  // Mount the live region before the first result so announcements are picked up.
  const status = document.createElement('div');
  status.id = toastId;
  status.className = 'sb-toast';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  Object.assign(status.style, {
    position: 'fixed',
    insetBlockEnd: '1rem',
    insetInlineEnd: '1rem',
    maxInlineSize: 'calc(100% - 2rem)',
    pointerEvents: 'none',
    zIndex: '1000',
  });
  document.body.append(status);

  const message = document.createElement('span');
  Object.assign(message.style, {
    display: 'block',
    overflowWrap: 'anywhere',
    padding: '0.75rem 1rem',
    border: '1px solid CanvasText',
    backgroundColor: 'Canvas',
    color: 'CanvasText',
  });
  let dismiss;

  /**
   * Copy one button's usage and announce the outcome.
   *
   * @param {HTMLButtonElement} trigger - Enabled copy control that owns the usage text.
   * @returns {Promise<void>} Completion after the copy result has been shown.
   */
  async function copyFromTrigger(trigger) {
    const text = trigger.dataset.usage;
    if (!text) return;

    const copied = await copyText(text);
    message.textContent = copied
      ? 'Copied to clipboard'
      : 'Unable to copy to clipboard';
    status.replaceChildren(message);
    // Give each result a full display interval when copy requests arrive close together.
    clearTimeout(dismiss);
    dismiss = setTimeout(
      /**
       * Clear the displayed result after its announcement interval.
       *
       * @returns {void}
       */
      () => status.replaceChildren(),
      2000,
    );
  }

  // Story controls can be replaced on rerender so listen at the document boundary.
  document.addEventListener(
    'click',
    /**
     * Resolve clicks on a button or its children to one enabled copy trigger.
     *
     * @param {MouseEvent} event - Click dispatched inside the preview document.
     */
    (event) => {
      const trigger = event.target.closest?.(triggerSelector);
      if (trigger) void copyFromTrigger(trigger);
    },
  );
}

// The status ID also prevents a second listener if the preview loads this module again.
if (!document.getElementById(toastId)) installCopyUsage();
