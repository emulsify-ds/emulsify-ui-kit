/** @file Seek native CSS transitions without clicking links or dismissing popovers. */

const fractions = [0.2, 0.5, 0.8];

// Offscreen captures can resize Chrome to 1px, moving a tab indicator,
// collapsing Section or reparenting Main into the Header drawer mid-fade.
export const viewportTargets =
  '[role=tab], [data-menu-responsive-mode], .js-main-nav';

// The glyph mask compares two screenshots. A moving underline between
// captures would make background pixels count as text.
function pauseTransitions() {
  const active = document
    .getAnimations()
    .filter(
      (animation) =>
        animation.playState === 'running' &&
        (animation instanceof CSSTransition ||
          (animation instanceof CSSAnimation &&
            animation.animationName === 'motion-link-sweep')),
    );
  for (const animation of active) animation.pause();
  return active;
}

function seek(transitions, fraction) {
  for (const animation of transitions) {
    const { delay, duration } = animation.effect.getTiming();
    animation.currentTime = delay + fraction * duration;
  }
}

async function sampleDirection(page, measure, step, settled) {
  const transitions = await page.evaluateHandle(pauseTransitions);
  try {
    const properties = await transitions.evaluate((list) =>
      list.map((item) => item.transitionProperty ?? item.animationName),
    );
    // An instant switch has the same pixels at all three offsets.
    const offsets =
      settled && step.direction === 'enter' ? [...fractions, 1] : fractions;
    for (const fraction of properties.length ? offsets : [null]) {
      if (fraction !== null) await transitions.evaluate(seek, fraction);
      await measure({ ...step, fraction, properties });
    }
  } finally {
    // Start the other direction at its actual endpoint, never at 80%.
    await transitions.evaluate((list) => {
      for (const animation of list) animation.finish();
    });
    await transitions.dispose();
  }
}

/**
 * Force the same pseudo-classes as the style parity audit. Each target is
 * isolated so a hover cannot supply the keyboard focus paint or vice versa.
 */
export async function sampleInteractions(
  page,
  controls,
  phase,
  measure,
  { press = false } = {},
) {
  if (!controls.length) return;
  if (!(await page.evaluate(() => matchMedia('(hover: hover)').matches)))
    throw new Error('Run with a hover-capable pointer (use Xvfb on Linux).');
  // CDP propagates focus-within to ancestors but misses the control
  // itself. Integrated fields use it to give the frame the only ring.
  const states = [
    ['hover', ['hover']],
    ['focus-visible', ['focus', 'focus-within', 'focus-visible']],
  ];
  // A pointer press adds an inset wash on top of the hover fill.
  if (press) states.push(['press', ['hover', 'active']]);
  const client = await page.createCDPSession();
  try {
    await client.send('DOM.enable');
    await client.send('CSS.enable');
    const { root } = await client.send('DOM.getDocument');
    await page.mouse.move(0, 0);
    // A window coming to the front under the real cursor can cancel a
    // paused exit between the background and glyph captures. Only the
    // forced pseudo-classes should supply input during these samples.
    await client.send('Input.setIgnoreInputEvents', { ignore: true });
    for (const control of controls) {
      await page.evaluate(
        async (selector, targets) => {
          const target = document.querySelector(selector);
          if (!target?.closest(targets)) return;
          target.scrollIntoView({ block: 'center', behavior: 'instant' });
          // Let ResizeObserver restore the wide menu before reading effects.
          await new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          );
          const transitions = document
            .getAnimations()
            .filter((animation) => animation instanceof CSSTransition);
          await Promise.allSettled(transitions.map((item) => item.finished));
        },
        control,
        viewportTargets,
      );
      for (const [state, active] of states) {
        for (const direction of ['enter', 'leave']) {
          // Full-page layouts can reattach navigation nodes between captures.
          // The selector stays stable even when Chrome replaces its node ID.
          const { nodeId } = await client.send('DOM.querySelector', {
            nodeId: root.nodeId,
            selector: control,
          });
          if (!nodeId) throw new Error('Missing contrast target: ' + control);
          try {
            await client.send('CSS.forcePseudoState', {
              nodeId,
              forcedPseudoClasses: direction === 'enter' ? active : [],
            });
            await phase('Sampling transitions', () =>
              sampleDirection(
                page,
                measure,
                { control, state, direction },
                press,
              ),
            );
          } catch (error) {
            throw new Error(
              [control, state, direction, error.message].join(' '),
              { cause: error },
            );
          }
        }
      }
    }
  } finally {
    try {
      await client.send('Input.setIgnoreInputEvents', { ignore: false });
    } finally {
      await client.detach();
    }
  }
}
