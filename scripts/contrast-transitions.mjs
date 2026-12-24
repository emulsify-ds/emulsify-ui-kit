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
export async function sampleInteractions(page, controls, phase, measure) {
  if (!controls.length) return;
  if (!(await page.evaluate(() => matchMedia('(hover: hover)').matches)))
    throw new Error('Run with a hover-capable pointer (use Xvfb on Linux).');
  const client = await page.createCDPSession();
  try {
    await client.send('DOM.enable');
    await client.send('CSS.enable');
    const { root } = await client.send('DOM.getDocument');
    await page.mouse.move(0, 0);
    for (const control of controls) {
      // Chrome temporarily resizes the page for offscreen screenshots.
      // Keep tab indicators and responsive menus in view. A capture must
      // not slide the pill or collapse and reopen a menu during a sample.
      await page.evaluate(async (selector) => {
        const target = document.querySelector(selector);
        if (!target?.closest('[role=tab], [data-menu-responsive-mode]')) return;
        target.scrollIntoView({ block: 'center', behavior: 'instant' });
        // Let ResizeObserver restore the wide menu before reading effects.
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        );
        const transitions = document
          .getAnimations()
          .filter((animation) => animation instanceof CSSTransition);
        await Promise.allSettled(transitions.map((item) => item.finished));
      }, control);
      for (const state of ['hover', 'focus-visible']) {
        // CDP propagates focus-within to ancestors but misses the control
        // itself. Integrated fields use it to give the frame the only ring.
        const active =
          state === 'hover' ? [state] : ['focus', 'focus-within', state];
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
    await client.detach();
  }
}
