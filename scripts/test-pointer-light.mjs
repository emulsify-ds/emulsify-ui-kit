/**
 * @file Check opt-in highlights over text and trace a sweep across 12 cards.
 */
import assert from 'node:assert/strict';
import { parseArgs } from 'node:util';
import { launch } from 'puppeteer';
import tokens from '../src/base/tokens/tokens.json' with { type: 'json' };
import { measureRenderedContrast } from './a11y-rendered-contrast.mjs';
import {
  startPaletteServer,
  storybookGlobals,
  waitForPreviewGlobals,
} from './storybook-globals.mjs';

const { values } = parseArgs({
  options: {
    'storybook-dir': { type: 'string', default: '.out' },
    trace: { type: 'string' },
  },
});
const teaser = {
  id: 'components-teaser--teaser',
  args: 'teaserExample:navigation;teaserStyle:card;teaserShowMedia:!false;teaser__pointer_light:!true',
  gradient: 'gradient:option-1',
  text: [
    '.teaser__heading-link--stretched',
    '.teaser__summary',
    '.teaser__overline',
    '.teaser__labels .cta__label',
    '.teaser__meta dt',
    '.teaser__meta dd',
  ],
};
const hero = {
  id: 'components-hero--hero',
  args: 'hero__media_type:none;hero__height:auto;hero__pointer_light:!true',
  gradient: 'hero__gradient:option-1',
  text: ['.cta__label'],
};
const target = '#storybook-root [data-pointer-light]';

async function open(page, component, scenario, gradient = false) {
  await page.mouse.move(0, 0);
  const query = new URLSearchParams({
    viewMode: 'story',
    id: component.id,
    args: component.args + (gradient ? ';' + component.gradient : ''),
    globals: storybookGlobals(scenario),
  });
  await page.goto(`${server.baseUrl}/iframe.html?${query}`, {
    waitUntil: 'networkidle0',
  });
  await waitForPreviewGlobals(page, scenario);
  await page.evaluate(() => document.fonts.ready);
  assert.equal(
    await page.$$eval(target, (nodes) => nodes.length),
    1,
    component.id,
  );
  assert.equal(
    await page.$eval(
      target,
      (node) =>
        node.closest('[data-component-colorway]').dataset.componentGradient,
    ),
    gradient ? 'option-1' : undefined,
    component.id,
  );
}

// Let both the pointer update and the CSS transitions it starts finish.
async function settle(page) {
  await page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    await Promise.all(
      document
        .getAnimations()
        .filter(
          (animation) => animation.effect.getTiming().iterations !== Infinity,
        )
        .map((animation) => animation.finished),
    );
  });
}

async function lit(page) {
  await settle(page);
  return page.$eval(target, (node) => {
    const paint = getComputedStyle(node, '::after');
    if (paint.content === 'none' || paint.opacity === '0') return false;
    if (paint.opacity !== '1' || !paint.maskImage.includes('radial-gradient'))
      throw new Error('Expected the full radial highlight');
    const pixel = new OffscreenCanvas(1, 1).getContext('2d');
    pixel.fillStyle = paint.backgroundColor;
    pixel.fillRect(0, 0, 1, 1);
    if (!pixel.getImageData(0, 0, 1, 1).data[3])
      throw new Error('The highlight is transparent');
    // The double-size mask runs in the opposite direction to the pointer.
    const positions = paint.maskPosition.split(' ');
    for (const [index, axis] of ['x', 'y'].entries()) {
      const position = parseFloat(positions[index]);
      const pointer = parseFloat(
        node.style.getPropertyValue('--pointer-' + axis),
      );
      if (!(Math.abs(100 - position - pointer) < 0.1))
        throw new Error(
          `Mask did not reach pointer ${axis} (${position}% vs ${pointer}%)`,
        );
    }
    return true;
  });
}

// Put the peak of the light directly under the ink, even for a full-width paragraph.
async function contrast(page, component, scenario, gradient) {
  await open(page, component, scenario, gradient);
  const context = [
    component.id,
    scenario.colorway,
    gradient ? 'gradient' : scenario.variation,
  ].join(' ');
  const lowest = new Map();
  for (const selector of component.text) {
    const text = target + ' ' + selector;
    const { x, y } = await page.$eval(text, (node) => {
      const range = document.createRange();
      const run = [...node.childNodes].find(
        (child) =>
          child.nodeType === Node.TEXT_NODE && child.textContent.trim(),
      );
      const center = Math.floor(run.length / 2);
      const glyph = center + run.textContent.slice(center).search(/\S/);
      range.setStart(run, glyph);
      range.setEnd(run, glyph + 1);
      const rect = range.getBoundingClientRect();
      return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
    });
    await page.mouse.move(x, y);
    assert.ok(await lit(page), `${context} missing highlight over ${selector}`);
    const [measurement] = await measureRenderedContrast(
      page,
      [text],
      null,
      'current',
    );
    assert.ok(
      measurement?.complete && measurement.ratios.length,
      `${context} missing ink at ${selector}`,
    );
    for (const { ratio, minimum } of measurement.ratios) {
      assert.ok(
        ratio >= minimum,
        `${context} ${selector} ${ratio}:1 below ${minimum}:1`,
      );
      lowest.set(minimum, Math.min(lowest.get(minimum) ?? Infinity, ratio));
    }
  }
  console.log(
    context,
    ...Array.from(
      lowest,
      ([threshold, ratio]) =>
        `${threshold === 3 ? 'large' : 'normal'} text minimum ${ratio.toFixed(2)}:1`,
    ),
  );
  await page.mouse.move(0, 0);
  assert.equal(await lit(page), false, 'Light remained after pointerleave');
}

/** Clone the rendered story before attachment so all twelve cards own a behavior. */
function gridPoints(selector) {
  const card = document.querySelector(selector);
  const grid = document.createElement('div');
  grid.style.cssText =
    'display:grid; grid-template-columns:repeat(4,1fr); gap:16px';
  const behavior = window.Drupal.behaviors.emulsifyTeaser;
  behavior.detach(card, {}, 'unload');
  card.replaceWith(grid);
  grid.append(card);
  for (let i = 1; i < 12; i += 1) grid.append(card.cloneNode(true));
  behavior.attach(grid);
  return Array.from(grid.children, (node) => {
    const { left, top, width, height } = node.getBoundingClientRect();
    return { left, width, y: top + height / 2 };
  });
}

/** Trace the actual preview thread, excluding initial layout and browser processes. */
async function trace(page) {
  await page.setViewport({ width: 1440, height: 1200 });
  await open(
    page,
    {
      ...teaser,
      args: teaser.args + ';width:wide;showMetadata:!false;showActions:!false',
    },
    { skin: 'air' },
  );
  const points = await page.evaluate(gridPoints, target);
  await settle(page);
  await page.tracing.start({
    path: values.trace,
    categories: [
      '-*',
      'devtools.timeline',
      'disabled-by-default-devtools.timeline',
      'toplevel',
      'blink.user_timing',
    ],
  });
  await page.evaluate(() => performance.mark('light-start'));
  for (const [index, { left, width, y }] of points.entries()) {
    for (const fraction of [0.2, 0.5, 0.8]) {
      await page.mouse.move(left + width * fraction, y);
      const position = await page.evaluate(
        async (selector, i) => {
          await new Promise(requestAnimationFrame);
          const node = document.querySelectorAll(selector)[i];
          return parseFloat(node.style.getPropertyValue('--pointer-x'));
        },
        target,
        index,
      );
      assert.ok(
        Math.abs(position - fraction * 100) < 1,
        `Card ${index + 1} missed pointer move`,
      );
    }
  }
  await page.mouse.move(0, 0);
  await settle(page);
  await page.evaluate(() => performance.mark('light-end'));
  const data = await page.tracing.stop();
  const { traceEvents } = JSON.parse(new TextDecoder().decode(data));
  const start = traceEvents.find((event) => event.name === 'light-start');
  const end = traceEvents.find((event) => event.name === 'light-end');
  const events = traceEvents.filter(
    (event) =>
      event.pid === start.pid &&
      event.tid === start.tid &&
      event.ts >= start.ts &&
      event.ts < end.ts,
  );
  const tasks = events.filter((event) => event.name === 'RunTask' && event.dur);
  assert.ok(tasks.length, 'No renderer tasks in trace');
  const layouts = events.filter((event) => event.name === 'Layout');
  const longest = Math.max(...tasks.map((event) => event.dur)) / 1000;
  console.log(
    `12 cards, ${layouts.length} layouts, ${tasks.length} tasks, longest ${longest}ms`,
  );
  assert.equal(layouts.length, 0, 'Layout during pointer sweep');
  assert.ok(longest < 50, 'Long task during pointer sweep');
}

const server = await startPaletteServer(values['storybook-dir']);
let browser;
try {
  browser = await launch({
    headless: process.env.EMULSIFY_TEST_HEADED !== '1',
    defaultViewport: { width: 1280, height: 800 },
  });
  const page = await browser.newPage();
  assert.ok(
    await page.evaluate(
      () => matchMedia('(hover: hover) and (pointer: fine)').matches,
    ),
    'Run with a hover-capable fine pointer',
  );
  await trace(page);
  await page.setViewport({ width: 1280, height: 800 });
  for (const component of [teaser, hero]) {
    for (const colorway of Object.keys(tokens.colorways)) {
      for (const variation of ['light', 'dark']) {
        await contrast(
          page,
          component,
          { skin: 'air', colorway, variation },
          false,
        );
      }
      await contrast(
        page,
        component,
        { skin: 'air', colorway, variation: 'dark' },
        true,
      );
    }
    for (const skin of ['classic', 'none']) {
      await open(page, component, { skin });
      await page.hover(target);
      assert.equal(
        await lit(page),
        false,
        `${component.id} unexpected light in ${skin}`,
      );
    }
    await open(page, component, { skin: 'air' });
    for (const [name, value] of [
      ['prefers-reduced-motion', 'reduce'],
      ['prefers-reduced-transparency', 'reduce'],
      ['forced-colors', 'active'],
    ]) {
      await page.mouse.move(0, 0);
      await page.emulateMediaFeatures([{ name, value }]);
      await page.hover(target);
      assert.equal(
        await lit(page),
        false,
        `${component.id} unexpected light under ${name}`,
      );
    }
    await page.emulateMediaFeatures([]);
  }
} finally {
  try {
    await browser?.close();
  } finally {
    await server.close();
  }
}
