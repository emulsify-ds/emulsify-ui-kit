/**
 * @file Exercises the CTA event on the mounted button in CTA and Search.
 */

export const busyControl = {
  name: 'Busy',
  control: 'boolean',
  table: { category: 'Behavior' },
};

/**
 * Set Busy without replacing the button or its form.
 *
 * @param {object} context - The current Storybook canvas and controls.
 * @param {HTMLElement} context.canvasElement - The mounted preview.
 * @param {object} context.args - Story controls.
 */
export function syncBusy({ canvasElement, args }) {
  const busy = args.busy === true;
  const button = canvasElement.querySelector('form button.cta');
  if (button && button.hasAttribute('data-cta-busy') !== busy) {
    button.dispatchEvent(
      new CustomEvent('emulsify:set-busy', { detail: { busy } }),
    );
  }
}
