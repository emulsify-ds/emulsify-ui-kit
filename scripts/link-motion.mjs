/**
 * @file Sample the underlines painted by Text, Main Navigation, clean CTA and metadata links.
 */
import assert from 'node:assert/strict';

const text = '.text a[href="#visiting-hours"]';
const main =
  '.js-main-nav .base-menu__link[href]:not([aria-current]) .base-menu__link-text';
const clean = 'a.cta[data-cta-variant="clean"] .cta__label .cta__text';
const author = '.byline__author';
const reply = '.comments__links a[data-cta-variant="link"] .cta__text';
const reviews = 'a.rating__count';
const permalink = '.byline__permalink';

// Observe the actual effect in the preview. Matching keyframes alone could
// still hide a discrete jump, and the effect can finish between driver calls.
function observe(selector) {
  const line = document.querySelector(selector);
  const link = line.closest('a');
  const style = getComputedStyle(line);
  const motion = () =>
    line
      .getAnimations()
      .find(
        (a) =>
          a.playState !== 'finished' &&
          a.effect.getKeyframes().some((frame) => frame.backgroundSize),
      );
  const widths = () =>
    style.backgroundSize
      .split(', ')
      .map((layer) => Math.round(parseFloat(layer)));
  // Catch short effects in the input task. Some engines apply the new
  // style later, so listen for the effect itself as well.
  const inputs = ['mouseenter', 'mouseleave', 'focus', 'blur'];
  for (const event of [...inputs, 'transitionrun', 'animationstart'])
    link.addEventListener(event, () => motion()?.pause());

  return (focus) => {
    const animation = motion();
    const duration = animation?.effect.getTiming().duration;
    const samples = [];
    if (animation) {
      for (const fraction of [0.25, 0.5, 0.75]) {
        animation.currentTime = duration * fraction;
        samples.push(widths());
      }
      animation.finish();
    }
    return {
      active: link.matches(focus ? ':focus-visible' : ':hover'),
      duration,
      samples,
      widths: widths(),
      positions: style.backgroundPositionX.split(', ').map(parseFloat),
      gradient: style.backgroundImage.includes('linear-gradient'),
      underline: style.textDecorationLine.includes('underline'),
      clone: style.boxDecorationBreak === 'clone',
    };
  };
}

function checkSize({ skin, reduced }, state, sweep, active, dir, name) {
  const label = name + (active ? ' active ' : ' rest ') + JSON.stringify(state);
  assert.equal(state.active, active, label);
  if (skin === 'none' || reduced) {
    assert.equal(state.duration, undefined, label);
    assert.equal(state.gradient, false, label);
    if (skin !== 'none') assert.equal(state.underline, sweep || active, label);
    return;
  }

  assert.ok(state.gradient && !state.underline, label);
  if (sweep && !active) {
    assert.equal(state.duration, undefined, label);
    assert.equal(state.widths[0] + state.widths[1], 100, label);
    return;
  }
  const start = dir === 'rtl' ? 100 : 0;
  const [early, middle, late] = state.samples;
  const partial = (width) => width > 0 && width < 100;
  assert.equal(state.duration, skin === 'air' ? 160 : 333, label);
  if (sweep) {
    // The old stroke recedes to the far edge before the new stroke grows.
    assert.deepEqual(state.positions, [100 - start, start], label);
    assert.ok(partial(early[0]) && partial(late[1]), label);
    assert.deepEqual(middle, [0, 0], label);
    assert.deepEqual(state.widths, [0, 100], label);
  } else {
    assert.deepEqual(state.positions, [active ? start : 100 - start], label);
    const [short, long] = active ? [early, late] : [late, early];
    assert.ok(short[0] < middle[0] && middle[0] < long[0], label);
    assert.deepEqual(state.widths, [active ? 100 : 0], label);
  }
}

// Force real wraps without inserting breaks or splitting the inline link.
function prepare(line, lines, dir) {
  const link = line.closest('a');
  document.documentElement.dir = dir;
  // The CTA can be the only tab stop. Give Shift+Tab a target in the page.
  link.parentElement.tabIndex = 0;
  if (lines > 1) {
    const label = line.parentElement;
    if (line === link) label.replaceChildren(link);
    label.style.inlineSize = '9ch';
    label.style.whiteSpace = 'normal';
    line.textContent = Array(lines).fill('Museum').join(' ');
  }
  link.scrollIntoView({ block: 'center', behavior: 'instant' });
  const fragments = line.getClientRects();
  const [first] = fragments;
  return {
    x: first.left + first.width / 2,
    y: first.top + first.height / 2,
    count: fragments.length,
  };
}

async function checkPair(context, selector, lines, dir, read) {
  const { page, skin, reduced } = context;
  const mode = reduced ? 'reduced' : 'normal';
  const name = `${skin} ${mode} ${selector} ${lines} lines ${dir}`;
  const { x, y, count } = await page.$eval(selector, prepare, lines, dir);
  assert.equal(count, lines, name);
  for (const focus of [false, true]) {
    const label = name + (focus ? ' keyboard' : ' pointer');
    if (focus)
      await page.$eval(selector, (line) =>
        line.closest('a').parentElement.focus(),
      );
    for (const active of [true, false]) {
      if (focus) {
        if (!active) await page.keyboard.down('Shift');
        await page.keyboard.press('Tab');
        if (!active) await page.keyboard.up('Shift');
      } else await page.mouse.move(active ? x : 1, active ? y : 1);
      const state = await read(focus);
      if (lines > 1 && skin !== 'none' && !reduced)
        assert.ok(state.clone, label);
      const sweep = [text, author, reply, reviews].includes(selector);
      checkSize(context, state, sweep, active, dir, label);
    }
  }
}

export async function checkLinkMotion(context) {
  const { page, open, skin, reduced, firefox } = context;
  await page.mouse.move(1, 1);
  for (const [story, selector, args] of [
    ['components-typography-text--text', text],
    ['components-navigation-main--main', main],
    ['components-cta--cta', clean, 'ctaStyle:clean'],
    ['components-byline--byline', author],
    ['components-byline--byline', permalink],
    ['components-comments--comments', reply],
    ['components-rating--rating', reviews],
  ]) {
    await open(story, selector, args);
    const sample = await page.evaluateHandle(observe, selector);
    const read = (focus) =>
      sample.evaluate((measure, key) => measure(key), focus);
    // Metadata links use a single box even when their text wraps.
    const fragments = [author, permalink, reviews].includes(selector)
      ? [1]
      : [1, 2, 3];
    for (const lines of fragments)
      for (const dir of ['ltr', 'rtl'])
        await checkPair(context, selector, lines, dir, read);
    // Puppeteer's print and forced color emulation require Chromium.
    if (!firefox && !reduced && skin !== 'none') {
      await page.emulateMediaType('print');
      const print = await read();
      assert.ok(
        print.underline && !print.gradient,
        skin + ' print ' + selector,
      );
      await page.emulateMediaType('screen');
      await page.emulateMediaFeatures([
        { name: 'forced-colors', value: 'active' },
      ]);
      const forced = await read();
      assert.ok(
        forced.underline && !forced.gradient,
        skin + ' forced colors ' + selector,
      );
      await page.emulateMediaFeatures([
        { name: 'prefers-reduced-motion', value: 'no-preference' },
      ]);
    }
    await sample.dispose();
  }
}
