/**
 * @file Check skin interaction states, unstyled playback and shared navigation.
 */
import assert from 'node:assert/strict';
import { isDeepStrictEqual, parseArgs } from 'node:util';
import { launch } from 'puppeteer';
import { contrastRatio } from '../src/util/color.js';
import { checkActionMenus } from './action-menu-states.mjs';
import { checkMenus } from './menu-states.mjs';
import { reportRecheck } from './report-recheck.mjs';
import { checkTableStates } from './table-check.mjs';
import { checkTooltips } from './tooltip-states.mjs';
import {
  startPaletteServer,
  storybookGlobals,
  waitForPreviewGlobals,
} from './storybook-globals.mjs';

const { values } = parseArgs({
  options: {
    browser: { type: 'string', default: 'chrome' },
    skin: { type: 'string' },
    colorway: { type: 'string', default: 'cast-iron' },
    'storybook-dir': { type: 'string', default: '.out' },
  },
});

const skins = ['air', 'classic', 'none'].filter(
  (name) => values.skin === undefined || values.skin === name,
);
assert.ok(skins.length, 'Choose air, classic or none');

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
    marker: 'accent',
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
    story: 'forms-form-inputs--textfield',
    args: 'form_input__placeholder:Your name',
    target: 'input[type=text]:placeholder-shown',
    hint: true,
  },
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

const pressOnly = [
  { story: 'tags--tags', target: '.tags__link[href]' },
  { story: 'tags--tags', target: '.tags__remove', args: 'tagsStyle:removable' },
  { story: 'gallery--gallery', target: '.js-offcanvas__trigger' },
  { story: 'offcanvas--offcanvas', target: '.js-offcanvas__trigger' },
  { story: 'forms-search--search', target: '.search__submit' },
  {
    story: 'audio-player--audio-player',
    target: '[data-audio-player-state="ready"] .waveform-btn:enabled',
  },
  {
    story: 'slider--slider',
    target: '[data-slider-ready] .js-slider__next:enabled',
  },
  {
    story: 'slider--slider',
    target: '[data-slider-ready] .js-slider__dot:not([aria-current="true"])',
    args: 'slider__pager:active-state',
  },
  { story: 'back-to-top--back-to-top', target: '.js-back-to-top' },
];

/** Include the final frame of the feedback transition before sampling. */
async function settle(page) {
  // Switching panels can retire a transition without resolving its original
  // finished promise. Check the live set through the final paint instead.
  await page.waitForFunction(async () => {
    await new Promise(requestAnimationFrame);
    return document
      .getAnimations()
      .every(
        (a) =>
          a.effect.getTiming().iterations === Infinity ||
          a.playState === 'finished',
      );
  });
}

/**
 * Sample a strip of painted fill above the label, away from text and borders.
 * Main selects with an underline, Section with a leading edge. Use the actual
 * mark for both, and the center dot or solid upper fill for checked choices.
 * A screenshot includes the Tabs accent even when another element paints it.
 */
async function sample(page, node, marker) {
  const clip = await node.evaluate((el, marker) => {
    const { x, y, width, height } = el.getBoundingClientRect();
    const offset = {
      edge: height / 2,
      underline: height - 1,
      accent: height - 2,
      dot: height / 2,
      box: height / 2 - 6,
    };
    return {
      x: Math.floor(x + (marker === 'edge' ? 1 : width / 2 - 2)),
      y: Math.floor(y + (offset[marker] ?? 6)),
      width: marker === 'edge' ? 1 : 5,
      height: marker === 'edge' ? 5 : 1,
    };
  }, marker);
  // A clipped screenshot changes the viewport and can clear :hover in
  // headed Chromium. Crop the same pixels in the canvas instead.
  const png = await page.screenshot({
    encoding: 'base64',
    captureBeyondViewport: false,
  });
  return page.evaluate(
    async (data, { x, y, width, height }) => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + data;
      await image.decode();
      if (
        x < 0 ||
        y < 0 ||
        x + width > image.width ||
        y + height > image.height
      )
        throw new Error('Paint sample outside the viewport');
      const ctx = document.createElement('canvas').getContext('2d');
      ctx.drawImage(image, x, y, width, height, 0, 0, 1, 1);
      return [...ctx.getImageData(0, 0, 1, 1).data]
        .slice(0, 3)
        .map((v) => v / 255);
    },
    png,
    clip,
  );
}

/** Ink is the paint on text-only controls. Teaser and choices paint on ::before. */
async function appearance(page, node, control) {
  const state = await node.evaluate((el, { card, pseudo, ink, hint }) => {
    const surface = card ? el.closest('.teaser') : el;
    const style = getComputedStyle(surface, pseudo);
    const ring = getComputedStyle(surface);
    // A broken hint color can inherit the field ink and still pass contrast.
    if (hint && getComputedStyle(el, '::placeholder').color === style.color) {
      const state = el.matches(':hover') ? 'hover' : 'rest';
      throw new Error(
        `Hint matches typed text on ${el.matches(':focus') ? 'focus' : state}`,
      );
    }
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

/** Establish real hover before measuring. A headed window can lose its
 * pointer when the browser restores the viewport after a screenshot. */
async function hoverControl(page, node) {
  const hovered = () => node.evaluate((el) => el.matches(':hover'));
  await node.hover();
  await settle(page);
  if (!(await hovered())) {
    await page.mouse.move(1, 1);
    await node.hover();
    await settle(page);
    assert.ok(await hovered(), 'Pointer missed the control');
    const { searchParams } = new URL(page.url());
    const target = await node.evaluate(
      (el) => el.id || el.classList[0] || el.localName,
    );
    reportRecheck(
      `${searchParams.get('id')} (${searchParams.get('globals')}) reached ${target} on the second hover.`,
    );
  }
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

/**
 * Keep focus and native pickers out of the comparison. A mouse down must
 * change the actual surface, even when the browser doesn't focus the control.
 */
async function press(page, node, { card, pseudo }, skin, pointer = node) {
  const read = () =>
    node.evaluate(
      (el, card, pseudo, skin) => {
        const box = card ? el.closest('.teaser') : el;
        const inner = card && skin === 'classic';
        const surface = inner ? box.querySelector('.teaser__inner') : box;
        const style = getComputedStyle(surface, inner ? null : pseudo);
        // A link's underline or a card's own transition can replace the
        // shadow transition while the final press paint still looks correct.
        const index = style.transitionProperty
          .split(', ')
          .indexOf('box-shadow');
        const times = style.transitionDuration.split(', ');
        return {
          paint: [style.backgroundColor, style.boxShadow],
          duration: index < 0 ? 0 : parseFloat(times[index % times.length]),
          reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
          bounds: [
            box.getBoundingClientRect().toJSON(),
            el.getBoundingClientRect().toJSON(),
          ],
        };
      },
      card,
      pseudo,
      skin,
    );
  await hoverControl(page, pointer);
  await pointer.evaluate((el) =>
    el.addEventListener('mousedown', (event) => event.preventDefault(), {
      once: true,
    }),
  );
  const before = await read();
  await page.mouse.down();
  try {
    await settle(page);
    const down = await read();
    assert.ok(
      await pointer.evaluate((el) => el.matches(':active, :disabled')),
      'Control was not pressed',
    );
    assert.deepEqual(down.bounds, before.bounds, 'Press moved the hit area');
    const changed = !isDeepStrictEqual(down.paint, before.paint);
    if (changed) {
      const timing = skin === 'air' ? [0.08, 0.24] : [0.1665, 0.333];
      assert.deepEqual(
        [down.duration, before.duration],
        down.reduced ? [0, 0] : timing,
        'Expected half feedback on press and spatial timing on release',
      );
    }
    return changed;
  } finally {
    // Release outside the control to avoid navigation or a selection change.
    await page.mouse.move(1, 1);
    await page.mouse.up();
    await settle(page);
  }
}

/** Each outer edge must still activate the real link, including stretched links. */
async function checkEdges(page, node, card) {
  await node.evaluate(
    (el, card) =>
      (card ? el.closest('.teaser') : el).scrollIntoView({
        block: 'center',
        behavior: 'instant',
      }),
    card,
  );
  await settle(page);
  const clicks = await node.evaluateHandle((el) => {
    const received = [];
    el.addEventListener('mousedown', (event) => event.preventDefault());
    el.addEventListener('click', (event) => {
      event.preventDefault();
      if (event.isTrusted) received.push(true);
    });
    return received;
  });
  const { x, y, width, height } = await node.evaluate(
    (el, card) =>
      (card ? el.closest('.teaser') : el).getBoundingClientRect().toJSON(),
    card,
  );
  for (const [left, top] of [
    [1, height / 2],
    [width - 1, height / 2],
    [width / 2, 1],
    [width / 2, height - 1],
  ])
    await page.mouse.click(x + left, y + top);
  await page.mouse.move(1, 1);
  await settle(page);
  assert.equal(
    await clicks.evaluate((events) => events.length),
    4,
    'Missed an edge click',
  );
}

/** Keep the preview and globals identical across each control's states. */
async function open(page, baseUrl, scenario, { story, args = '', target }) {
  const query = new URLSearchParams({
    id: 'components-' + story,
    viewMode: 'story',
    args,
    globals: storybookGlobals(scenario),
  });
  await page.mouse.move(1, 1);
  await page.goto(`${baseUrl}/iframe.html?${query}`, {
    // Slider can keep fetching media after its controls are ready. Wait for
    // data-slider-ready on both controls, as in the motion checks.
    waitUntil: story === 'slider--slider' ? 'load' : 'networkidle2',
  });
  if (target === '.js-back-to-top') {
    await page.waitForSelector('.sb-back-to-top__article');
    await page.evaluate(() =>
      window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }),
    );
  }
  await waitForPreviewGlobals(page, scenario);
  // Slider can remount while Storybook applies its globals. Acquire the
  // handle for the interaction only after the rendered controls settle.
  if (story === 'slider--slider') {
    await page.waitForSelector('[data-slider-ready]');
    await settle(page);
  }
  await page.evaluate(() => document.fonts.ready);
}

async function check(page, baseUrl, scenario, control) {
  const { story, target, args, selected, marker, card } = control;
  await open(page, baseUrl, scenario, control);
  const node = await page.waitForSelector(target, { visible: true });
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
  const { skin, variation } = scenario;
  const compareHover = skin === 'air' && controls.includes(control);
  const rest = compareHover && (await appearance(page, node, control));
  if (compareHover) await hoverControl(page, node);
  const hover = compareHover && (await appearance(page, node, control));
  if (story === 'tags--tags') {
    const readLabel = () =>
      node.evaluate((element) => {
        const style = getComputedStyle(element);
        return {
          decoration: style.textDecorationLine,
          image: style.backgroundImage,
          shadow: style.boxShadow,
          ink: style.color,
          fill: style.backgroundColor,
        };
      });
    const label = await readLabel();
    assert.equal(label.decoration, 'none');
    assert.equal(label.image, 'none');
    assert.equal(label.shadow, 'none');
    await hoverControl(page, node);
    const active = await readLabel();
    assert.notEqual(active.fill, label.fill);
    assert.deepEqual(active, { ...label, fill: active.fill });
    await focusControl(page, node);
    assert.deepEqual(await readLabel(), active);
    assert.ok((await appearance(page, node, control)).ring);
  }
  const changed = await press(page, node, control, skin);
  const failures = changed ? [] : ['press matches hover'];
  if (marker === 'box' || marker === 'dot') {
    const label = await node.evaluateHandle((el) => el.labels[0]);
    if (!(await press(page, node, control, skin, label)))
      failures.push('label press matches hover');
  }
  const guard = {
    'input[type=text]': 'readonly',
    select: 'disabled',
    '.search__submit': 'aria-disabled',
  }[target];
  if (guard) {
    await node.evaluate((el, attr) => el.setAttribute(attr, 'true'), guard);
    if (await press(page, node, control, skin))
      failures.push(`press changed a ${guard} control`);
    await node.evaluate((el, attr) => el.removeAttribute(attr), guard);
    await settle(page);
  }
  const edges = card || args === 'ctaStyle:primary';
  if (edges) await checkEdges(page, node, card);
  const label = `${skin} ${variation} ${story} ${target}${edges ? ' 4 edge clicks' : ''}`;
  if (!compareHover) {
    console.log(label, failures.join(', ') || 'press passed');
    return failures.length === 0;
  }
  assert.ok(
    !rest.hover && !rest.focus && !rest.ring,
    'Expected an unfocused, unhovered control',
  );
  assert.ok(
    hover.hover && !hover.focus && !hover.ring,
    'Expected pointer hover without a focus ring',
  );
  const ratio = contrastRatio(rest.paint, hover.paint);
  const rim = rest.border !== hover.border || rest.shadow !== hover.shadow;

  // A broken color-mix() can drop the fill while a new shadow still paints.
  const clear = 'rgba(0, 0, 0, 0)';
  if (rest.background !== clear && hover.background === clear)
    failures.push('hover lost the painted surface');
  if (!(ratio >= 1.1 || rim)) failures.push('hover is indistinct');
  let selection = '';
  if (selected) {
    const current = await page.waitForSelector(selected, { visible: true });
    const active = await sample(page, current, marker);
    const fill = ['edge', 'underline', 'accent'].includes(marker)
      ? await sample(page, current)
      : null;
    const difference = contrastRatio(active, hover.paint);
    selection = `, selected ${difference.toFixed(3)}`;
    if (!(difference >= 1.2)) failures.push('selection is indistinct');
    await hoverControl(page, current);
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
    await hoverControl(page, disabled);
    const after = await appearance(page, disabled, control);
    assert.equal(
      await press(page, disabled, control, skin),
      false,
      'Press changed a disabled choice',
    );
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
    `${label} hover ${ratio.toFixed(3)}${rim ? ', rim/shadow' : ''}${selection} ${failures.join(', ') || 'passed'}`,
  );
  return failures.length === 0;
}

/** An empty label and a screen-reader-only label must both leave the icon centered. */
async function checkStructureIcons(page, baseUrl) {
  const scenario = { skin: 'none', colorway: 'system', variation: 'light' };
  for (const story of ['tooltip--tooltip', 'slider--slider']) {
    await open(page, baseUrl, scenario, { story });
    const offsets = await page.$$eval('.cta > .cta__icon', (icons) => {
      const center = (element) => {
        const { x, width } = element.getBoundingClientRect();
        return x + width / 2;
      };
      return icons
        .filter((icon) => icon.getClientRects().length)
        .map((icon) => center(icon) - center(icon.parentElement));
    });
    assert.ok(offsets.length, `${story}: no visible icon buttons`);
    for (const offset of offsets) {
      assert.ok(
        Math.abs(offset) < 1,
        `${story}: icon off center by ${offset}px`,
      );
    }
  }
}

/** Exercise the enhanced player without the package stylesheet. */
async function checkWaveform(page, baseUrl) {
  for (const variation of ['light', 'dark']) {
    await page.emulateMediaFeatures([
      { name: 'prefers-color-scheme', value: variation },
    ]);
    await open(
      page,
      baseUrl,
      { skin: 'none', colorway: 'system', variation },
      {
        story: 'audio-player--audio-player',
        args: 'audio_player__waveform_style:seekbar;showTranscriptLink:!true',
      },
    );
    await page.waitForSelector('[data-audio-player-state="ready"]');
    const play = await page.waitForSelector('aria/Play[role="button"]');
    const seek = await page.waitForSelector('aria/Seek[role="slider"]');
    for (const node of [play, seek]) {
      const { width, height } = await node.boundingBox();
      assert.ok(width >= 24 && height >= 24, 'Audio control target too small');
    }
    await play.click();
    await page.waitForSelector('aria/Pause[role="button"]');
    await page.waitForFunction(
      (slider) => Number(slider.ariaValueNow) > 0,
      {},
      seek,
    );
    await page.keyboard.press('Tab');
    const focus = await appearance(page, seek, {});
    assert.ok(focus.focus && focus.ring, 'Missing seek focus ring');
    await page.keyboard.press('Space');
    await page.waitForSelector('aria/Play[role="button"]');
    // Home seeks back to the beginning even on a host without byte ranges.
    await page.keyboard.press('Home');
    await page.waitForFunction(
      (slider) => slider.ariaValueNow === '0',
      {},
      seek,
    );
    await page.keyboard.press('Tab');
    assert.ok(await page.$('.audio-player__transcript:focus-visible'));
    console.log(`none ${variation} playback, seek and transcript passed`);
  }
}

async function checkPaint(page, baseUrl) {
  assert.ok(
    await page.evaluate(() => matchMedia('(hover: hover)').matches),
    'Run with a hover-capable pointer',
  );
  let failed = 0;
  for (const variation of ['light', 'dark']) {
    await page.emulateMediaFeatures([
      { name: 'prefers-color-scheme', value: variation },
    ]);
    for (const skin of skins) {
      if (skin === 'none') continue;
      const scenario = { skin, colorway: values.colorway, variation };
      for (const control of [...controls, ...pressOnly]) {
        try {
          if (!(await check(page, baseUrl, scenario, control))) failed += 1;
        } catch (error) {
          console.error(
            skin,
            variation,
            control.story,
            control.target,
            error.message,
          );
          failed += 1;
        }
      }
    }
  }
  assert.equal(failed, 0, `${failed} state checks failed`);
}

async function run(baseUrl, coarse) {
  const firefox = values.browser === 'firefox';
  const viewport = { width: 1280, height: 800, hasTouch: coarse };
  const browser = await launch({
    browser: values.browser,
    // Headless Linux can report hover: none even with a mouse. Use CI’s Xvfb display.
    headless: process.env.EMULSIFY_TEST_HEADED !== '1',
    defaultViewport: viewport,
    // BiDi sends touch events but does not change Firefox's pointer media queries.
    ...(firefox &&
      coarse && {
        extraPrefsFirefox: {
          'ui.primaryPointerCapabilities': 1,
          'ui.allPointerCapabilities': 1,
        },
      }),
  });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(15000);
    if (!firefox && !coarse) {
      if (values.skin !== 'none') await checkPaint(page, baseUrl);
      if (skins.includes('none')) {
        await checkStructureIcons(page, baseUrl);
        await checkWaveform(page, baseUrl);
      }
    }
    for (const skin of skins) {
      const scenario = { skin, colorway: values.colorway, variation: 'dark' };
      const context = {
        hoverControl,
        page,
        skin,
        open: (story, args) => open(page, baseUrl, scenario, { story, args }),
        settle: () => settle(page),
      };
      if (!firefox && !coarse) {
        await checkMenus(context);
        await checkTableStates(context);
      }
      await checkActionMenus(context, coarse);
      await page.setViewport(viewport);
      await checkTooltips(context, coarse);
      await page.setViewport(viewport);
    }
  } finally {
    await browser.close();
  }
}

assert.ok(
  ['chrome', 'firefox'].includes(values.browser),
  'Choose chrome or firefox',
);
const server = await startPaletteServer(values['storybook-dir']);
try {
  for (const coarse of [false, true]) await run(server.baseUrl, coarse);
} finally {
  await server.close();
}
