/**
 * @file Drupal.behaviors.emulsifyErrorSummary focuses the first new
 * .js-error-summary with data-error-summary-focus enabled on each Drupal
 * attachment. Native keyboard and pointer clicks on .js-error-summary__link
 * focus the linked field and bring its label or legend into view. The
 * .js-form-input__combobox and .js-form-input__editor hooks connect enhanced
 * fields. The behavior leaves ARIA state to the markup and releases listeners
 * and the emulsify-error-summary once key on unload.
 */

const selector = '.js-error-summary';
const onceKey = 'emulsify-error-summary';

/**
 * Finds component roots within a lifecycle update.
 *
 * @param {Document|DocumentFragment|Element} context - Root of the Drupal update.
 * @returns {Element[]|NodeListOf<Element>} Matching roots in the context.
 */
function rootsIn(context) {
  const descendants = context.querySelectorAll(selector);
  // An Ajax fragment can be a component root itself.
  return context.matches?.(selector) ? [context, ...descendants] : descendants;
}

/**
 * Finds the element named by a local fragment, including URL-encoded IDs.
 *
 * @param {HTMLAnchorElement} link - Error link to a field.
 * @returns {HTMLElement|null} Fragment destination when it exists.
 */
function targetFor(link) {
  const href = link.getAttribute('href');
  if (!href?.startsWith('#') || href.length === 1) return null;
  const id = href.slice(1);
  const document = link.ownerDocument;
  const literalTarget = document.getElementById(id);
  if (literalTarget) return literalTarget;
  try {
    return document.getElementById(decodeURIComponent(id));
  } catch {
    return null;
  }
}

/**
 * Tries to focus an available element with the specified scroll behavior.
 *
 * @param {HTMLElement} target - Candidate focus destination.
 * @param {FocusOptions} [options] - Options passed to native focus.
 * @returns {boolean} Whether the destination accepted focus.
 */
function tryFocus(target, options) {
  if (target.disabled) return false;
  for (let element = target; element; element = element.parentElement) {
    if (
      element.hasAttribute('hidden') ||
      element.hasAttribute('inert') ||
      element.getAttribute('aria-hidden') === 'true' ||
      element.getAttribute('aria-disabled') === 'true'
    )
      return false;
  }
  // Native focus also respects CSS visibility and disabled fieldsets.
  target.focus?.(options);
  return target.ownerDocument.activeElement === target;
}

/**
 * Finds and focuses the field or the first available control in a group.
 *
 * @param {HTMLElement} target - Native fragment destination.
 * @param {boolean} group - Whether the destination contains grouped fields.
 * @returns {HTMLElement|null} The control that accepted focus.
 */
function focusControl(target, group) {
  const options = { preventScroll: true };
  if (group) {
    for (const field of target.getElementsByTagName('*')) {
      const isField =
        'labels' in field ||
        field.isContentEditable ||
        ['radio', 'checkbox', 'combobox'].includes(field.getAttribute('role'));
      if (isField && field.tabIndex >= 0 && tryFocus(field, options))
        return field;
    }
    return null;
  }
  if (target.hidden && target.matches('.js-form-input__combobox')) {
    // Form Input retargets the label to the visible editor during enhancement.
    const editor = target.ownerDocument.getElementById(`${target.id}--editor`);
    if (editor?.matches('.js-form-input__editor') && tryFocus(editor, options))
      return editor;
  }
  return tryFocus(target, options) ? target : null;
}

/**
 * Gets the first available label referenced by an ARIA ID list.
 *
 * @param {HTMLElement} element - A control or group with a labelledby reference.
 * @returns {HTMLElement|null} Referenced label when it exists.
 */
function referencedLabel(element) {
  const references = element.getAttribute('aria-labelledby')?.trim();
  if (!references) return null;
  for (const id of references.split(/\s+/)) {
    const label = element.ownerDocument.getElementById(id);
    if (label) return label;
  }
  return null;
}

/**
 * Finds the question to show above a focused field or group.
 *
 * @param {HTMLElement} control - Focused field.
 * @param {HTMLElement|null} group - The fieldset or group linked to directly.
 * @returns {HTMLElement} Label, legend, or field to scroll into view.
 */
function scrollAnchor(control, group) {
  const label = control.labels?.[0] ?? referencedLabel(control) ?? control;
  let question = group ? referencedLabel(group) : null;
  for (
    let parent = control.parentElement;
    parent;
    parent = parent.parentElement
  ) {
    if (parent.localName === 'fieldset') {
      // A choice group shares one question across all of its controls.
      if (group || control.type === 'radio' || control.type === 'checkbox') {
        for (const child of parent.children) {
          if (child.localName !== 'legend') continue;
          question = child;
          break;
        }
      }
      break;
    }
    if (parent === group) break;
  }
  if (question) {
    const window = control.ownerDocument.defaultView;
    const height = window.visualViewport?.height ?? window.innerHeight;
    const distance =
      control.getBoundingClientRect().bottom -
      question.getBoundingClientRect().top;
    // Keep the question above the field when both fit in the current viewport.
    if (distance <= height) return question;
  }
  return label;
}

/**
 * Moves focus on ordinary activation and preserves native fragment fallback.
 *
 * @param {MouseEvent} event - Pointer or keyboard click inside the summary.
 */
function activateLink(event) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  )
    return;
  const link = event.target.closest?.('.js-error-summary__link');
  if (!link) return;
  const target = targetFor(link);
  if (!target) return;
  const group =
    target.localName === 'fieldset' ||
    ['group', 'radiogroup'].includes(target.getAttribute('role'));
  const control = focusControl(target, group);
  if (!control) return;

  event.preventDefault();
  const anchor = scrollAnchor(control, group ? target : null);
  // An option label can sit lower than its control. Center it in that case.
  const startsBelowControl =
    anchor.getBoundingClientRect().top > control.getBoundingClientRect().top;
  anchor.scrollIntoView({
    block: startsBelowControl ? 'center' : 'start',
    inline: 'nearest',
  });
}

Drupal.behaviors.emulsifyErrorSummary = {
  /**
   * Enhances new summaries and focuses the first available one that opts in.
   *
   * @param {Document|DocumentFragment|Element} context - Root of the attachment.
   */
  attach(context) {
    let focused = false;
    for (const summary of once(onceKey, rootsIn(context))) {
      summary.addEventListener('click', activateLink);
      if (!focused && summary.dataset.errorSummaryFocus === 'true')
        focused = tryFocus(summary);
    }
  },

  /**
   * Releases the once key when Drupal unloads component markup.
   *
   * @param {Document|DocumentFragment|Element} context - Root being detached.
   * @param {object} settings - Settings supplied by Drupal.
   * @param {string} trigger - Reason for the detach call.
   */
  detach(context, settings, trigger) {
    // A move keeps the existing attachment.
    if (trigger !== 'unload') return;
    for (const summary of once.remove(onceKey, rootsIn(context))) {
      summary.removeEventListener('click', activateLink);
    }
  },
};
