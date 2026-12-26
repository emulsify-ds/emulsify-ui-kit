/**
 * @file Exercise Skin Settings through the editor and the real Storybook preview.
 */
import assert from 'node:assert/strict';
import { parseArgs } from 'node:util';
import { launch } from 'puppeteer';
import { startPaletteServer } from './storybook-globals.mjs';
import {
  checkEditorAction,
  checkEditorFields,
  openGroup,
} from './editor-checks.mjs';
import { installedColorways } from '../src/util/storybook-colorways.js';

const { values } = parseArgs({
  options: { 'storybook-dir': { type: 'string', default: '.out' } },
});
const { items, selected } = installedColorways;
const settings = 'guides-skin-settings--skin-settings';
const builder = 'guides-colorway-builder--colorway-builder';
const elevation = 'base-elevation--elevation';
const cta = '.cta[data-cta-variant="primary"]';
const specimen = '[data-colorway-builder-specimen] ' + cta;
const preset = '[data-skin-settings-preset]';
const action = (name) => `[data-skin-settings-action="${name}"]`;
const colorAction = (name) => `[data-colorway-builder-action="${name}"]`;
const server = await startPaletteServer(values['storybook-dir']);

/** Read the actual control, including inherited spacing and the local ink. */
async function measure(button) {
  // Color transitions run even with reduced motion enabled.
  await Promise.allSettled(
    button
      .getAnimations()
      .filter((animation) => animation instanceof CSSTransition)
      .map((animation) => animation.finished),
  );
  const css = getComputedStyle(button);
  const value = (name) =>
    css.getPropertyValue(name).trim().replace(/^\./u, '0.');
  const ctx = new OffscreenCanvas(1, 1).getContext('2d');
  const color = (ink) => {
    ctx.fillStyle = ink;
    return ctx.fillStyle;
  };
  return {
    radius: value('--r-md'),
    space: value('--space-8'),
    hook: value('--cta-color'),
    ink: color(css.color),
    heading: color(value('--clr-heading')),
    support: color(value('--pal-support-900')),
  };
}

/** Confirm that each named preset reaches the CTA with the expected density. */
async function expectPaint(frame, selector, kind) {
  const result = await frame.$eval(selector, measure);
  if (kind === 'rounded') {
    assert.equal(result.radius, '1rem');
    assert.equal(result.space, '0.4375rem');
    assert.equal(
      result.ink,
      result.heading,
      'Use the local Container heading color',
    );
  } else if (kind === 'serif') {
    assert.equal(result.radius, '0');
    assert.equal(result.space, '0.625rem');
  } else {
    assert.equal(result.hook, '');
    assert.equal(result.space, '0.5rem');
    assert.equal(result.radius, kind === 'structure' ? '' : '0.625rem');
  }
  return result;
}

/** Only public skin and colorway choices drive the manager. */
async function choose(page, label, value) {
  const menu = await page.waitForSelector(`button[aria-label^="${label} "]`);
  await menu.click();
  const item = await page.waitForSelector(
    `[role="option"][id$="-opt-${value}"]`,
    { visible: true },
  );
  await item.click();
  await page.mouse.move(0, 0);
}

/** Wait for actual content after a toolbar switch, navigation or reload. */
async function expectManager(page, skin, selection, kind, docs = false) {
  const frame = await page.waitForFrame((candidate) =>
    candidate.url().includes('/iframe.html?'),
  );
  await frame.waitForSelector(`head[data-emulsify-skin="${skin}"]`);
  const root = docs ? '#storybook-docs' : '#storybook-root';
  const selector = `${root} [data-component-colorway="${selection}"] ${cta}`;
  await frame.waitForSelector(selector, { visible: true });
  return expectPaint(frame, selector, kind);
}

async function open(page, id, skin = 'air', extra = '') {
  await page.goto(
    `${server.baseUrl}/iframe.html?viewMode=story&id=${id}&globals=skin:${skin}${extra}`,
  );
  await page.waitForSelector(`head[data-emulsify-skin="${skin}"]`);
  if (id === settings)
    await page.waitForSelector('.js-skin-settings[data-ready]');
  else if (id === builder)
    await page.waitForSelector('.js-colorway-builder[data-ready]');
  else if (id === elevation)
    await page.waitForSelector('.sb-elevation__sample');
  else await page.waitForSelector('#storybook-root ' + cta);
}

// A valid editor value can still be lost when the production CSS is minified.
// Check the painted properties on both sides of a colorway boundary.
async function checkElevation(page) {
  await open(page, elevation);
  const rows = await page.$$eval('.sb-elevation__samples', (lists) =>
    lists.map((list) =>
      Array.from(list.children, (node) => getComputedStyle(node).boxShadow),
    ),
  );
  assert.equal(rows.length, 3, 'White, Waves and dark samples');
  for (const shadows of rows) {
    assert.equal(shadows[0], 'none');
    assert.equal(new Set(shadows).size, 5, 'Air shows five distinct depths');
  }
  assert.notDeepEqual(rows[0], rows[2], 'Air adjusts shadows in dark sections');
}

async function expectState(page, applied) {
  const state = await page.waitForSelector('[data-skin-settings-applied]', {
    visible: true,
  });
  const { active, live, message } = await state.evaluate((node) => ({
    active: node.dataset.applied,
    live: node.role === 'status' || node.ariaLive === 'polite',
    message: node.textContent.trim(),
  }));
  assert.equal(active, String(applied), message);
  assert.ok(live && message, 'Announce the applied state');
  return message;
}

async function applyRounded(page) {
  await open(page, settings);
  await expectState(page, false);
  await checkEditorFields(page);
  assert.deepEqual(
    await page.$$eval('[data-skin-token^="--el-"]', (fields) =>
      fields
        .filter((field) => CSS.supports('box-shadow', field.placeholder))
        .map((field) => field.dataset.skinToken),
    ),
    ['--el-flat', '--el-raised', '--el-lifted', '--el-floating', '--el-modal'],
    'Skin Settings lists every elevation role with a valid shadow',
  );
  await page.select(preset, 'Rounded');
  await openGroup(page, '[data-skin-settings-hooks]');
  await page.select('[data-hook-component]', 'base');
  const shared = await page.$(
    '[data-hook-name="--base-scroll-control-background"]',
  );
  await page.select('[data-hook-component]', 'jump-menu');
  assert.ok(
    await shared.evaluate(
      (input) => input === document.querySelector('[data-hook-name]'),
    ),
    'Shared hooks keep their node and follow the new group order',
  );
  await page.select('[data-hook-component]', 'banner');
  assert.ok(await page.$('[data-hook-name="--banner-media-position"]'));
  assert.equal(await page.$('[data-hook-name="--banner-media-radius"]'), null);
  await page.select('[data-hook-component]', 'offcanvas');
  assert.match(
    await page.$eval(
      '[data-hook-name="--offcanvas-border-radius"]',
      (input) =>
        document.getElementById(input.getAttribute('aria-describedby'))
          .textContent,
    ),
    /only to centered modals/u,
  );
  await page.type('[data-hook-name="--offcanvas-border-radius"]', '37px');
  await page.keyboard.press('Tab');
  const search = await page.$('[data-hook-search]');
  await search.type('--cta-color');
  assert.ok(await search.evaluate((input) => input === document.activeElement));
  await checkEditorFields(page);
  assert.match(
    await page.$eval(
      '[data-hook-status][role="status"]',
      (node) => node.textContent,
    ),
    /hooks? for Call to Action/u,
  );
  await page.keyboard.press('Tab');
  assert.ok(
    await page.$eval(
      '[data-hook-component]',
      (select) => select === document.activeElement && select.offsetWidth > 0,
    ),
    'Tab to the visible Hook Group after filtering',
  );
  const hook = '[data-hook-name="--cta-color"]';
  await page.type(hook, 'var(--clr-heading)');
  await page.keyboard.press('Tab');
  await expectPaint(page, specimen, 'rounded');
  await page.focus(action('apply'));
  await page.keyboard.press('Enter');
  const applied = await expectState(page, true);

  // A valid draft edit followed by invalid input must leave Rounded applied.
  await page.select(preset, 'Serif');
  assert.notEqual(
    await expectState(page, true),
    applied,
    'Identify unapplied edits',
  );
  await expectPaint(page, specimen, 'serif');
  await page.type(hook, '#fff');
  await page.keyboard.press('Tab');
  await page.waitForSelector(hook + '[aria-invalid="true"]');
  await page.click(action('apply'));
  await openGroup(page, '[data-skin-settings-transfer]');
  await page.type('[data-skin-settings-paste]', '{bad JSON');
  await checkEditorAction(
    page,
    action('import'),
    '[data-skin-settings-transfer-status]',
    /JSON/iu,
  );
  await expectState(page, true);
  await expectPaint(page, specimen, 'serif');
}

async function checkNavigation(page) {
  const link = await page.waitForSelector(
    '[data-hook-story][href*="components-cta--cta"]',
    { visible: true },
  );
  const href = new URL(await link.evaluate((node) => node.href));
  assert.match(href.searchParams.get('globals'), /skin:air/u);
  assert.doesNotMatch(href.searchParams.get('globals'), /settings:/u);
  await Promise.all([page.waitForNavigation(), link.click()]);
  const light = selected.value + ' light';
  await expectManager(page, 'air', light, 'rounded');
  assert.equal(await page.$('button[aria-label^="Apply settings to"]'), null);
  await choose(page, 'Container Colorway Variation', 'dark');
  let current = selected.value;
  for (const { value } of items) {
    if (value !== current) await choose(page, 'Container Colorway', value);
    current = value;
    await expectManager(page, 'air', value + ' dark', 'rounded');
  }
  for (const [skin, kind] of [
    ['classic', 'default'],
    ['none', 'structure'],
    ['air', 'rounded'],
  ]) {
    await choose(page, 'Preview an installed skin', skin);
    await expectManager(page, skin, current + ' dark', kind);
  }
  await page.goto(
    `${server.baseUrl}/?path=/docs/components-cta--docs&globals=skin:air;colorway:${selected.value};colorwayVariation:light;settings:serif`,
  );
  await expectManager(page, 'air', light, 'rounded', true);
  await page.reload();
  await expectManager(page, 'air', light, 'rounded', true);

  // The Hero and Callout use distinct dark colorways inside Home’s light frame.
  await open(page, 'examples-home--home');
  const hero = await expectPaint(
    page,
    '#section-home-introduction ' + cta,
    'rounded',
  );
  const callout = await expectPaint(
    page,
    '#section-try-emulsify ' + cta,
    'rounded',
  );
  assert.notEqual(
    hero.ink,
    callout.ink,
    'A hook must not freeze the outer color',
  );
}

/** Applied radii must leave joined surfaces and one-sided markers straight. */
async function checkRoundedEdges(page) {
  const show = async (id, args = '') => {
    await page.goto(
      `${server.baseUrl}/iframe.html?viewMode=story&id=${id}&globals=skin:air&args=${args}`,
    );
    await page.waitForSelector('head[data-emulsify-settings="air"]');
  };
  const radius = async (selector, expected = '0px', pseudo = null) => {
    const element = await page.waitForSelector(selector);
    const value = await element.evaluate(
      (node, part) => getComputedStyle(node, part).borderRadius,
      pseudo,
    );
    assert.equal(value, expected, selector + (pseudo ?? ''));
  };
  const straightAccent = async (selector, edge) => {
    await page.waitForSelector(selector);
    const corners = await page.$$eval(
      selector,
      (items, side) =>
        items.map((item) => {
          const css = getComputedStyle(item);
          return [
            css.borderStartStartRadius,
            side === 'top'
              ? css.borderStartEndRadius
              : css.borderEndStartRadius,
          ];
        }),
      edge,
    );
    assert.ok(corners.length > 1, selector);
    for (const pair of corners)
      assert.deepEqual(pair, ['0px', '0px'], selector);
  };

  await show('layout-container--container', 'container__style:contained');
  await radius('.container');
  await radius('.container__inner');
  await radius('.container', '0px', '::after');
  await show('components-banner--banner', 'banner__style:color-block');
  await radius('.container--banner');
  await radius('.banner__content');
  await radius('.banner__media img');
  await expectPaint(page, '.banner__content ' + cta, 'rounded');
  await show('components-banner--banner', 'banner__media_type:video');
  await radius('.banner__media .video__player');

  await show('components-stats-group--stats-group');
  await straightAccent('.stats-group__item', 'top');
  await show('components-status--status', 'status__dismissible:!true');
  await straightAccent('.status__message', 'inline-start');
  await show('components-navigation-section--section');
  await radius('.section__link[aria-current="page"]');
  for (const layout of ['list', 'bar']) {
    await show(
      'components-navigation-jump-menu--jump-menu',
      'jump_menu__layout:' + layout,
    );
    await radius('.jump-menu__link[aria-current="true"]');
  }
  for (const type of ['pane', 'modal']) {
    await show('components-offcanvas--offcanvas', 'offcanvas__type:' + type);
    await page.waitForSelector('[data-offcanvas-ready]');
    await radius('.offcanvas__dialog');
    await page.click('.offcanvas__trigger');
    await radius(
      '.offcanvas__dialog:is(:modal, :popover-open)',
      type === 'modal' ? '37px' : '0px',
    );
    await page.keyboard.press('Escape');
  }
}

/** Clearing either editor must keep the other editor’s applied changes. */
async function checkEditors(page) {
  await open(page, settings, 'classic');
  await page.select(preset, 'Serif');
  await page.click(action('apply'));
  await expectState(page, true);
  await open(page, builder);
  await openGroup(page, '[data-colorway-builder-mappings]');
  await page.select('[data-colorway-builder-edit-role]', 'heading');
  await page.select(
    '[data-colorway-builder-edit-palette]',
    '--pal-support-900',
  );
  await page.click(colorAction('apply'));
  const canvas = '#storybook-root ' + cta;
  await open(page, 'components-cta--cta');
  const both = await expectPaint(page, canvas, 'rounded');
  assert.equal(both.heading, both.support);
  await open(page, builder);
  await page.click(colorAction('clear'));
  await open(page, 'components-cta--cta');
  const skinOnly = await expectPaint(page, canvas, 'rounded');
  assert.notEqual(skinOnly.heading, both.heading);

  await open(page, builder);
  await page.click(colorAction('apply'));
  await open(page, settings);
  await expectState(page, true);
  await page.click(action('clear'));
  await expectState(page, false);
  await expectPaint(page, specimen, 'serif');
  await open(page, 'components-cta--cta', 'air', ';settings:custom');
  const colorOnly = await expectPaint(page, canvas, 'default');
  assert.equal(colorOnly.heading, both.heading);

  await open(page, settings, 'classic');
  await expectState(page, true);
  await page.click(action('reset'));
  await expectPaint(page, specimen, 'default');
  await open(page, 'components-cta--cta', 'classic');
  await expectPaint(page, canvas, 'serif');
}

/** Keep the Builder usable at the largest supported spacing factor. */
async function checkNarrowBuilder(page) {
  await open(page, settings);
  await page.click(action('reset'));
  await openGroup(page, '[data-skin-settings-density]');
  const factor = '[data-skin-settings-factor]';
  await page.$eval(factor, (input) => input.select());
  await page.type(factor, '4');
  await page.keyboard.press('Tab');
  await page.click(action('apply'));
  await expectState(page, true);
  await page.setViewport({ width: 320, height: 800 });
  await open(page, builder);
  const mappings = '[data-colorway-builder-mappings]';
  await openGroup(page, mappings);
  const size = await page.$eval(mappings + ' summary', (summary) => {
    const root = document.documentElement;
    return {
      spacing: getComputedStyle(root).getPropertyValue('--space-8').trim(),
      fits: root.scrollWidth <= root.clientWidth,
      label: summary.querySelector('span').offsetWidth,
    };
  });
  assert.equal(size.spacing, '2rem');
  assert.ok(size.fits && size.label >= 100, 'Room to read the summary');
}

let browser;
try {
  browser = await launch({
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewport({ width: 1440, height: 900 });
  await page.emulateMediaFeatures([
    { name: 'prefers-reduced-motion', value: 'reduce' },
  ]);
  await checkElevation(page);
  await applyRounded(page);
  const otherTab = await browser.newPage();
  await open(otherTab, 'components-cta--cta', 'air', ';settings:rounded');
  await expectPaint(otherTab, '#storybook-root ' + cta, 'default');
  await otherTab.close();
  await checkNavigation(page);
  await checkRoundedEdges(page);
  await checkEditors(page);
  await checkNarrowBuilder(page);
  assert.deepEqual(errors, []);
  console.log(
    'Skin Settings passed in Canvas and Docs, across skins, colorways, reloads and both editors.',
  );
} finally {
  await browser?.close();
  await server.close();
}
