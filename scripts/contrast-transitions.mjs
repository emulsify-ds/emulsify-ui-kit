/** @file Seek native CSS transitions without clicking links or dismissing popovers. */

const fractions = [0.2, 0.5, 0.8];

function pauseTransitions() {
  const active = document
    .getAnimations()
    .filter(
      (animation) =>
        animation instanceof CSSTransition && animation.playState === 'running',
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
      list.map((item) => item.transitionProperty),
    );
    // An instant switch has the same pixels at all three offsets.
    for (const fraction of properties.length ? fractions : [null]) {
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
export async function sampleInteractions(page, controls, measure) {
  if (!controls.length) return;
  if (!(await page.evaluate(() => matchMedia('(hover: hover)').matches)))
    throw new Error('Run with a hover-capable pointer (use Xvfb on Linux).');
  const client = await page.createCDPSession();
  try {
    await client.send('DOM.enable');
    await client.send('CSS.enable');
    const { root } = await client.send('DOM.getDocument');
    for (const control of controls) {
      const { nodeId } = await client.send('DOM.querySelector', {
        nodeId: root.nodeId,
        selector: control,
      });
      if (!nodeId) throw new Error('Missing contrast target: ' + control);
      for (const state of ['hover', 'focus-visible']) {
        const active = state === 'hover' ? [state] : ['focus', state];
        for (const direction of ['enter', 'leave']) {
          await client.send('CSS.forcePseudoState', {
            nodeId,
            forcedPseudoClasses: direction === 'enter' ? active : [],
          });
          await sampleDirection(page, measure, { control, state, direction });
        }
      }
    }
  } finally {
    await client.detach();
  }
}
