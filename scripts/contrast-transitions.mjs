/** @file Seek native CSS transitions without clicking links or dismissing popovers. */

// Each control already has a settled rest measurement before interaction.
export function sampleOffsets(direction, properties) {
  if (!properties.length) return [null];
  return direction === 'enter' ? [0.5, 1] : [0.5];
}

// Offscreen captures can resize Chrome to 1px, moving a tab indicator,
// collapsing Section or reparenting Main into the Header drawer mid-fade.
// Skin Builder has two scrollports. Center each control in its own column
// so the sticky preview cannot clip the focused Teaser links.
export const viewportTargets =
  '[role=tab], [data-menu-responsive-mode], .js-main-nav, .js-skin-builder';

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

async function sampleDirection(page, measure, step) {
  const transitions = await page.evaluateHandle(pauseTransitions);
  try {
    const properties = await transitions.evaluate((list) =>
      list.map((item) => item.transitionProperty ?? item.animationName),
    );
    for (const fraction of sampleOffsets(step.direction, properties)) {
      if (fraction !== null) await transitions.evaluate(seek, fraction);
      await measure({ ...step, fraction, properties });
    }
  } finally {
    // Start the other direction at its actual endpoint.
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
              sampleDirection(page, measure, { control, state, direction }),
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
