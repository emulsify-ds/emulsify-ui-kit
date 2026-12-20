/**
 * @file Compare Air's resting, hovered, selected and keyboard-focused controls.
 */
import assert from 'node:assert/strict';
import { isDeepStrictEqual, parseArgs } from 'node:util';
import { launch } from 'puppeteer';
import { contrastRatio } from '../src/util/color.js';
import {
  startPaletteServer,
  storybookGlobals,
  waitForPreviewGlobals,
} from './storybook-globals.mjs';

const { values } = parseArgs({
  options: {
    colorway: { type: 'string', default: 'cast-iron' },
    'storybook-dir': { type: 'string', default: '.out' },
  },
});

const controls = [
  ...['primary', 'secondary', 'link', 'clean'].map((style) => ({
    story: 'cta--cta',
    args: 'ctaStyle:' + style,
    target: `.cta[data-cta-variant="${style}"]`,
    ink: ['link', 'clean'].includes(style) ? '.cta__label' : null,
  })),
  { story: 'link-group--link-group', target: '.link-group__link' },
  { story: 'navigation-social--social', target: '.social-nav__link' },
  {
    story: 'teaser-examples--on-backgrounds',
    target: '[data-teaser-style="card"] .teaser__heading-link--stretched',
    card: true,
    pseudo: '::before',
  },
  {
    story: 'navigation-pager--pager',
    target: '.pager__link[href]',
    selected: '.pager__link[aria-current="page"]',
  },
  {
    story: 'navigation-main--main',
    target: '.main-nav__link',
    selected: '.main-nav__link[aria-current="page"]',
    marker: 'underline',
  },
  {
    story: 'navigation-section--section',
    target: '.section__link:not([aria-current])',
    selected: '.section__link[aria-current="page"]',
    marker: 'edge',
  },
  {
    story: 'tabs--tabs',
    target: '[role=tab][aria-selected=false]',
    selected: '[role=tab][aria-selected=true]',
    arrows: true,
  },
  { story: 'accordion--accordion', target: '.accordion__item__cta' },
  {
    story: 'disclosure--disclosure',
    target: '.disclosure__summary',
    ink: '.disclosure__icon',
  },
  { story: 'forms-form-inputs--textfield', target: 'input[type=text]' },
  {
    story: 'forms-form-inputs--checkbox',
    args: 'inputType:checkboxes',
    target: 'input[type=checkbox]:enabled:not(:checked)',
    selected: 'input[type=checkbox]:checked',
    marker: 'box',
    pseudo: '::before',
  },
  {
    story: 'forms-form-inputs--radio',
    target: 'input[type=radio]:enabled:not(:checked)',
    selected: 'input[type=radio]:checked',
    marker: 'dot',
    pseudo: '::before',
    arrows: true,
  },
  { story: 'forms-form-inputs--select', target: 'select' },
];

/** Include the final frame of the feedback transition before sampling. */
async function settle(page) {
  await page.evaluate(async () => {
    await new Promise(requestAnimationFrame);
    await Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect.getTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => {})),
    );
  });
}

/**
 * Sample a strip of painted fill above the label, away from text and borders.
 * Main selects with an underline, Section with a leading edge. Use the actual
 * mark for both, and the center dot or solid upper fill for checked choices.
 * A screenshot includes the Tabs pill even when another element paints it.
 */
async function sample(page, node, marker) {
  const clip = await node.evaluate((el, marker) => {
    const { x, y, width, height } = el.getBoundingClientRect();
    const offset = {
      edge: height / 2,
      underline: height - 1,
      dot: height / 2,
      box: height / 2 - 6,
    };
    return {
      x: Math.floor(scrollX + x + (marker === 'edge' ? 1 : width / 2 - 2)),
      y: Math.floor(scrollY + y + (offset[marker] ?? 6)),
      width: marker === 'edge' ? 1 : 5,
      height: marker === 'edge' ? 5 : 1,
    };
  }, marker);
  const png = await page.screenshot({ clip, encoding: 'base64' });
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + data;
    await image.decode();
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.drawImage(image, 0, 0, 1, 1);
    return [...ctx.getImageData(0, 0, 1, 1).data]
      .slice(0, 3)
      .map((v) => v / 255);
  }, png);
}

/** Ink is the paint on text-only controls. Teaser and choices paint on ::before. */
async function appearance(page, node, control) {
  const state = await node.evaluate((el, { card, pseudo, ink }) => {
    const surface = card ? el.closest('.teaser') : el;
    const style = getComputedStyle(surface, pseudo);
    const ring = getComputedStyle(surface);
    return {
      hover: el.matches(':hover'),
      focus: el.matches(':focus-visible'),
      ring:
        ring.outlineStyle !== 'none' &&
        parseFloat(ring.outlineWidth) >= 2 &&
        ring.outlineColor !== 'rgba(0, 0, 0, 0)',
      border:
        parseFloat(style.borderTopWidth) > 0 ? style.borderTopColor : null,
      background: style.backgroundColor,
      shadow: style.boxShadow,
      paint: ink ? getComputedStyle(el.querySelector(ink)).color : null,
    };
  }, control);
  if (!state.focus)
    state.paint ??= await sample(
      page,
      control.card
        ? await node.evaluateHandle((el) => el.closest('.teaser'))
        : node,
      ['box', 'dot'].includes(control.marker) ? control.marker : undefined,
    );
  return state;
}

/** Move the pointer away, then use real keyboard events to reach this control. */
async function focusControl(page, node, arrows) {
  await page.mouse.move(1, 1);
  // Radio groups and tab lists use roving focus. Tab to the current option first.
  for (let i = 0; i < 20; i += 1) {
    await page.keyboard.press('Tab');
    if (await node.evaluate((el) => document.activeElement === el)) break;
    if (
      arrows &&
      (await page.evaluate(() =>
        document.activeElement.matches('[role=tab],input[type=radio]'),
      ))
    ) {
      await page.keyboard.press('ArrowRight');
      break;
    }
  }
  await settle(page);
}

/** Keep the previews and globals identical across each control's three states. */
async function check(page, baseUrl, scenario, control) {
  const { story, target, args = '', selected, marker, card } = control;
  const query = new URLSearchParams({
    id: 'components-' + story,
    viewMode: 'story',
    args,
    globals: storybookGlobals(scenario),
  });
  await page.mouse.move(1, 1);
  await page.goto(`${baseUrl}/iframe.html?${query}`, {
    waitUntil: 'networkidle2',
  });
  const node = await page.waitForSelector(target, { visible: true });
  await waitForPreviewGlobals(page, scenario);
  await page.evaluate(() => document.fonts.ready);
  // The only stretched card in the fixtures sits on Waves. Use a plain ground here.
  if (card)
    await node.evaluate((el) =>
      el
        .closest('[data-component-colorway]')
        .removeAttribute('data-component-texture'),
    );
  // The Main fixture has no current link. Mark a sibling as the current page.
  if (marker === 'underline')
    await page.$$eval(target, (links) => {
      if (links.length < 2) throw new Error('Missing current-page sibling');
      links.at(-1).setAttribute('aria-current', 'page');
    });
  await node.evaluate((el) =>
    el.scrollIntoView({ block: 'center', behavior: 'instant' }),
  );
  await settle(page);
  const rest = await appearance(page, node, control);
  assert.ok(
    !rest.hover && !rest.focus && !rest.ring,
    'Expected an unfocused, unhovered control',
  );
  await node.hover();
  await settle(page);
  const hover = await appearance(page, node, control);
  assert.ok(
    hover.hover && !hover.focus && !hover.ring,
    'Expected pointer hover without a focus ring',
  );
  const ratio = contrastRatio(rest.paint, hover.paint);
  const rim = rest.border !== hover.border || rest.shadow !== hover.shadow;
  const failures = [];
  // A broken color-mix() can drop the fill while a new shadow still paints.
  const clear = 'rgba(0, 0, 0, 0)';
  if (rest.background !== clear && hover.background === clear)
    failures.push('hover lost the painted surface');
  if (!(ratio >= 1.1 || rim)) failures.push('hover is indistinct');
  let selection = '';
  if (selected) {
    const current = await page.waitForSelector(selected, { visible: true });
    const active = await sample(page, current, marker);
    const fill =
      marker === 'edge' || marker === 'underline'
        ? await sample(page, current)
        : null;
    const difference = contrastRatio(active, hover.paint);
    selection = `, selected ${difference.toFixed(3)}`;
    if (!(difference >= 1.2)) failures.push('selection is indistinct');
    await current.hover();
    await settle(page);
    assert.ok(
      await current.evaluate((el) => el.matches(':hover')),
      'Pointer missed selected item',
    );
    if (
      !isDeepStrictEqual(active, await sample(page, current, marker)) ||
      (fill && !isDeepStrictEqual(fill, await sample(page, current)))
    )
      failures.push('hover changed the current selection paint');
  }
  if (marker === 'box' || marker === 'dot') {
    const disabled = await page.waitForSelector('input:disabled', {
      visible: true,
    });
    const before = await appearance(page, disabled, control);
    await disabled.hover();
    await settle(page);
    const after = await appearance(page, disabled, control);
    assert.deepEqual(
      { ...after, hover: false },
      before,
      'Hover changed a disabled choice',
    );
  }
  await focusControl(page, node, control.arrows);
  const focus = await appearance(page, node, control);
  if (!focus.focus || !focus.ring || focus.hover)
    failures.push('missing independent keyboard focus ring');
  console.log(
    `${scenario.variation} ${target} hover ${ratio.toFixed(3)}${rim ? ', rim/shadow' : ''}${selection} ${failures.join(', ') || 'passed'}`,
  );
  return failures.length === 0;
}

const server = await startPaletteServer(values['storybook-dir']);
let browser;
try {
  browser = await launch({
    // Headless Linux can report hover: none even with a mouse. Use CI’s Xvfb display.
    headless: process.env.EMULSIFY_TEST_HEADED !== '1',
    defaultViewport: { width: 1280, height: 800 },
  });
  const page = await browser.newPage();
  page.setDefaultTimeout(15000);
  assert.ok(
    await page.evaluate(() => matchMedia('(hover: hover)').matches),
    'Run with a hover-capable pointer',
  );
  let failed = 0;
  for (const variation of ['light', 'dark']) {
    await page.emulateMediaFeatures([
      { name: 'prefers-color-scheme', value: variation },
    ]);
    const scenario = { skin: 'air', colorway: values.colorway, variation };
    for (const control of controls) {
      try {
        if (!(await check(page, server.baseUrl, scenario, control)))
          failed += 1;
      } catch (error) {
        console.error(variation, control.target, error.message);
        failed += 1;
      }
    }
  }
  assert.equal(failed, 0, `${failed} state checks failed`);
} finally {
  try {
    await browser?.close();
  } finally {
    await server.close();
  }
}
