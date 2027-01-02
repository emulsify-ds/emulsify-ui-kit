/**
 * @file Wires the Storybook motion demos through their static js-motion hooks.
 * Native buttons handle activation and keep focus. The disclosure reflects its
 * state with aria-expanded. Data attributes select the CSS animations.
 */

const mounts = new WeakSet();

/**
 * Toggles a motion demo and updates the label and state of its control.
 *
 * @param {MouseEvent} event - Click or keyboard activation within the demo.
 */
function activateDemo(event) {
  const button = event.target.closest(
    '.js-motion-toggle, .js-motion-entrance-button, .js-motion-replay',
  );
  if (!button) return;

  const target = event.currentTarget.querySelector(
    '#' + button.getAttribute('aria-controls'),
  );
  if (!target) return;

  if (button.classList.contains('js-motion-replay')) {
    // Only CSS creates these animations, so reduced motion stays in effect.
    for (const animation of target.getAnimations({ subtree: true })) {
      animation.currentTime = 0;
      animation.play();
    }
    return;
  }

  if (button.classList.contains('js-motion-toggle')) {
    const open = button.getAttribute('aria-expanded') === 'false';
    button.setAttribute('aria-expanded', String(open));
    button.textContent = open ? 'Hide content' : 'Show content';
    target.dataset.motionState = open ? 'open' : 'closed';
    return;
  }

  const played = target.dataset.motionPlayed !== 'true';
  target.dataset.motionPlayed = String(played);
  button.textContent = `${played ? 'Reset' : 'Play'} ${button.dataset.motionLabel}`;
}

/**
 * Attaches one listener for each rendered motion demo.
 *
 * @param {HTMLElement} canvas - Storybook canvas containing the demo.
 */
export function initMotionDemo(canvas) {
  const root = canvas.querySelector('.js-motion-demo');
  if (!root || mounts.has(root)) return;

  mounts.add(root);
  root.addEventListener('click', activateDemo);
}
