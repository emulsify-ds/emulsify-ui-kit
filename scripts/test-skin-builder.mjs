/**
 * @file Build, preview and transfer a child of Air and Classic from Storybook.
 */
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { launch } from 'puppeteer';
import { startPaletteServer } from './storybook-globals.mjs';
import {
  checkEditorAction,
  checkEditorFields,
  downloadLinks,
  openGroup,
} from './editor-checks.mjs';
import { installedColorways } from '../src/util/storybook-colorways.js';

const { values } = parseArgs({
  options: { 'storybook-dir': { type: 'string', default: '.out' } },
});
const { items, selected } = installedColorways;
const builder = 'guides-skin-builder--skin-builder';
const colors = 'guides-colorway-builder--colorway-builder';
const elevation = 'base-elevation--elevation';
const cta = '.cta[data-cta-variant="primary"]';
const preview = '[data-skin-builder-preview]';
const specimen = '#skin-preview-components ' + cta;
const ready = '.js-skin-builder[data-ready]';
const skin = (slug) => `[data-skin-parent="${slug}"]`;
const active = (slug) => ready + ' ' + skin(slug) + '[aria-pressed="true"]';
const action = (name) => `[data-skin-builder-action="${name}"]`;
const colorAction = (name) => `[data-colorway-builder-action="${name}"]`;
const field = (key) => `[data-edit="${key}"]:not([type=range])`;
const name = '#skin-builder-name';
const colorHook = 'var(--clr-heading)';
const folder = await mkdtemp(join(tmpdir(), 'skin-builder-'));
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
    font: value('--ff-heading'),
    ink: color(css.color),
    heading: color(value('--clr-heading')),
  };
}

/** Check the computed values on a real CTA, both inside and outside the editor. */
async function expectPaint(frame, selector, kind) {
  const result = await frame.$eval(selector, measure);
  if (kind === 'draft') {
    assert.match(result.font, /Georgia/u);
    assert.equal(result.radius, '1rem');
    assert.equal(result.space, '0.4375rem');
    assert.equal(
      result.ink,
      result.heading,
      'Use the local Container heading color',
    );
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
  // The head is always hidden. A draft and its parent can share a skin name,
  // so wait for the preview attribute to change before reading the CTA.
  const preview =
    kind === 'draft'
      ? '[data-emulsify-skin-preview]'
      : ':not([data-emulsify-skin-preview])';
  await frame.waitForSelector(`head[data-emulsify-skin="${skin}"]${preview}`);
  const root = docs ? '#storybook-docs' : '#storybook-root';
  const selector = `${root} [data-component-colorway="${selection}"] ${cta}`;
  await frame.waitForSelector(selector, { visible: true });
  return expectPaint(frame, selector, kind);
}

async function open(page, id, skin = 'air', parent = skin) {
  await page.goto(
    `${server.baseUrl}/iframe.html?viewMode=story&id=${id}&globals=skin:${skin}`,
  );
  await page.waitForSelector(`head[data-emulsify-skin="${parent}"]`);
  if (id === builder) await page.waitForSelector(ready);
  else if (id === colors)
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

/** Replace a field by keyboard, using its normal input and blur handlers. */
async function enter(page, selector, text) {
  await page.$eval(selector, (input) => input.select());
  await page.keyboard.type(text);
  await page.keyboard.press('Tab');
}

async function controls(page, parent) {
  await page.waitForSelector(active(parent));
  await checkEditorFields(page);
  const facts = await page.evaluate(() => {
    const main = document.querySelectorAll(
      '[data-setting]:not([data-more-fields] *)',
    );
    const issues = [];
    for (const row of main) {
      const input = row.querySelector('[data-edit]');
      const label = input.labels[0].textContent.trim();
      if (!label || label.includes('--') || !input.value) issues.push(label);
      const range = row.querySelector('input[type=range]');
      if (!range) continue;
      const unit = row.querySelector('[id$="-unit"]')?.textContent;
      if (unit && !['px', 'ms', '%'].includes(unit)) issues.push(unit);
      if (
        !input.getAttribute('aria-describedby')?.includes(input.id + '-help') ||
        Number(range.value) !== Number(input.value) ||
        !range.ariaValueText?.startsWith(input.value)
      )
        issues.push(label + ' slider');
    }
    return { count: main.length, issues };
  });
  assert.equal(facts.count, parent === 'air' ? 26 : 23);
  assert.deepEqual(facts.issues, []);
  assert.equal(
    await page.$eval(field('--el-raised'), (el) => el.value),
    parent === 'air' ? '100' : '0',
  );
  await enter(page, name, 'Air');
  assert.ok(await page.$(name + '[aria-invalid=true]'));
  await page.click(action('apply'));
  assert.equal(
    await page.evaluate(() => document.activeElement.id),
    'skin-builder-name',
  );
  const label = parent === 'air' ? 'Harbor' : 'Maple Grove';
  await enter(page, name, label);
  const slug = label.toLowerCase().replaceAll(' ', '-');
  assert.equal(
    await page.$eval('#skin-builder-folder', (el) => el.textContent),
    'src/skins/' + slug + '/',
  );
  const range = '[data-edit="--r-md"][type=range]';
  await page.focus(range);
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.$eval(field('--r-md'), (el) => el.value), '11');
  const reset = '[data-reset="--r-md"]';
  assert.match(
    await page.$eval(reset, (el) => el.ariaLabel),
    /Reset to 10 px.*Medium Corners/u,
  );
  await page.focus(reset);
  await page.keyboard.press('Enter');
  assert.equal(await page.$eval(range, (el) => el.ariaValueText), '10 px');
  assert.equal(await page.$eval(reset, (el) => el.hidden), true);
  const paragraph = '#skin-preview-page .text p';
  await enter(page, field('--fs-body'), '24');
  assert.equal(
    await page.$eval(paragraph, (el) => getComputedStyle(el).fontSize),
    '24px',
  );
  await page.click('[data-reset="--fs-body"]');
  assert.equal(
    await page.$eval(paragraph, (el) => getComputedStyle(el).fontSize),
    '18px',
  );
  await page.select(field('--ff-heading'), 'Georgia, serif');
  await enter(page, field('--r-md'), '16');
  await enter(page, field('--space-16'), '14');
  await enter(page, field('--mo-duration-feedback'), '185');
  if (parent === 'air') await enter(page, field('--glass-blur'), '22');
  await openGroup(page, '[data-skin-builder-more]');
  const search = '[data-skin-search]';
  await enter(page, search, '--banner-media-');
  assert.ok(await page.$(field('--banner-media-position')));
  assert.equal(await page.$(field('--banner-media-radius')), null);
  await enter(page, search, '--offcanvas-border-radius');
  await enter(page, field('--offcanvas-border-radius'), '37');
  await enter(page, search, '--cta-color');
  assert.ok(
    await page.$('[data-skin-group]:focus'),
    'Tab from search to the component selector',
  );
  assert.match(
    await page.$eval(
      '[data-skin-results][role="status"]',
      (el) => el.textContent,
    ),
    /Call to Action/u,
  );
  await page.select(field('--cta-color'), colorHook);
  await expectPaint(page, specimen, 'draft');
  await checkEditorAction(
    page,
    action('apply'),
    '[data-skin-builder-preview-status]',
    /applied/iu,
  );
  return slug;
}

/** Keep the downloaded file installable and reopen it without changing the live snapshot. */
async function transfer(page, download, parent, slug) {
  const filename = slug + '.skin.json';
  const file = JSON.parse(await download('download', filename));
  assert.equal(file.name, slug);
  assert.equal(file.extends, parent);
  assert.equal(file.tokens['--ff-heading'], 'Georgia, serif');
  assert.equal(file.tokens['--r-md'], '1rem');
  assert.equal(file.tokens['--mo-duration-feedback'], '185ms');
  assert.equal(file.settings['--space-8'], '0.4375rem');
  assert.equal(file.settings['--cta-color'], colorHook);
  assert.equal(
    file.tokens['--fs-body'],
    undefined,
    'Leave unedited tokens with the parent',
  );
  assert.equal(
    await page.$eval('[data-commands]', (el) => el.textContent),
    `npm run skin:new -- --from ${filename}\nnpm run skin:use -- ${slug}`,
  );
  await openGroup(page, '[data-skin-builder-exports]');
  const css = (await download('download-css', slug + '.css')).toString();
  assert.ok(css.includes('--r-md: 1rem;'));
  assert.ok(css.includes('--cta-color: var(--clr-heading);'));
  assert.ok(css.includes('[data-component-colorway]'));
  const zip = await download('download-figma', slug + '.figma.zip');
  assert.equal(zip.readUInt32LE(), 0x04034b50);
  await enter(page, field('--el-raised'), '201');
  await page.click(action('apply'));
  assert.ok(await page.$(field('--el-raised') + '[aria-invalid=true]:focus'));
  await page.click('[data-reset="--el-raised"]');
  await enter(page, field('--r-md'), '24');
  const input = await page.$('[data-skin-builder-file]');
  await writeFile(join(folder, 'broken.json'), '{oops');
  await input.uploadFile(join(folder, 'broken.json'));
  await page.waitForFunction(() =>
    document
      .querySelector('[data-skin-builder-transfer-status]')
      .textContent.includes('Could not open'),
  );
  assert.equal(await page.$eval(field('--r-md'), (el) => el.value), '24');
  await input.uploadFile(join(folder, filename));
  await page.waitForFunction(
    () => document.querySelector('[data-edit="--r-md"]').value === '16',
  );
  await expectPaint(page, specimen, 'draft');
  // Later edits should survive a reload and stay separate from the tab preview.
  await enter(page, field('--r-md'), '26');
  await page.reload();
  await page.waitForSelector(active(parent));
  assert.equal(await page.$eval(field('--r-md'), (el) => el.value), '26');
}

async function checkNavigation(page, parent, slug) {
  await page.goto(
    `${server.baseUrl}/?path=/story/components-cta--cta&globals=skin:${slug}`,
  );
  const light = selected.value + ' light';
  await expectManager(page, parent, light, 'draft');
  await choose(page, 'Container Colorway Variation', 'dark');
  let current = selected.value;
  for (const { value } of items) {
    if (value !== current) await choose(page, 'Container Colorway', value);
    current = value;
    await expectManager(page, parent, value + ' dark', 'draft');
  }
  for (const [choice, kind] of [
    ['classic', 'default'],
    ['none', 'structure'],
    [slug, 'draft'],
  ]) {
    await choose(page, 'Preview an installed skin', choice);
    await expectManager(
      page,
      choice === slug ? parent : choice,
      current + ' dark',
      kind,
    );
  }
  await page.goto(
    `${server.baseUrl}/?path=/docs/components-cta--docs&globals=skin:${slug};colorway:${selected.value};colorwayVariation:light`,
  );
  await expectManager(page, parent, light, 'draft', true);
  await page.reload();
  await expectManager(page, parent, light, 'draft', true);
  // Distinct dark colorways in Home must not inherit the outer ink.
  await open(page, 'examples-home--home', slug, parent);
  const hero = await expectPaint(
    page,
    '#section-home-introduction ' + cta,
    'draft',
  );
  const callout = await expectPaint(
    page,
    '#section-try-emulsify ' + cta,
    'draft',
  );
  assert.notEqual(hero.ink, callout.ink);
}

/** Applied radii must leave joined surfaces and one-sided markers straight. */
async function checkJoinedEdges(page) {
  const show = async (id, args = '') => {
    await page.goto(
      `${server.baseUrl}/iframe.html?viewMode=story&id=${id}&globals=skin:harbor&args=${args}`,
    );
    await page.waitForSelector('head[data-emulsify-skin-preview="harbor"]');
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
  await expectPaint(page, '.banner__content ' + cta, 'draft');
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

/** Watch the real manager rather than just the styles on a direct iframe. */
async function checkToolbar(page) {
  await page.goto(
    server.baseUrl + '/?path=/story/' + builder + '&globals=skin:air',
  );
  const frame = await page.waitForFrame((f) =>
    f.url().includes('/iframe.html?'),
  );
  await frame.waitForSelector(active('air'));
  assert.equal(await page.$('#storybook-panel-root'), null);
  await frame.click(skin('classic'));
  await page.waitForSelector('button[name=skin][aria-label$="Classic"]');
  await frame.waitForSelector(active('classic'));
  assert.match(
    await frame.$eval('[data-skin-builder-status]', (el) => el.textContent),
    /glass/iu,
  );
  assert.equal(await frame.$eval(field('--r-md'), (el) => el.value), '26');
  await frame.click(action('undo'));
  await frame.waitForSelector(active('air'));
  assert.equal(
    await frame.$eval(field('--glass-blur'), (el) => el.value),
    '22',
  );
  await choose(page, 'Preview an installed skin', 'classic');
  await frame.waitForSelector(active('classic'));
  await choose(page, 'Preview an installed skin', 'none');
  await frame.waitForSelector('[data-skin-builder-unavailable]');
  assert.equal(await frame.$('[data-skin-builder-controls]'), null);
  await choose(page, 'Preview an installed skin', 'air');
  await frame.waitForSelector(active('air'));
  const colorway = items.at(-1).value;
  await choose(page, 'Container Colorway', colorway);
  await choose(page, 'Container Colorway Variation', 'dark');
  await frame.waitForSelector(
    `${ready} ${preview} [data-component-colorway="${colorway} dark"] [data-skin-builder-specimen]`,
  );
  await frame.click(action('apply'));
  await page.waitForSelector(
    'button[name=skin][aria-label$="Harbor (preview)"]',
  );
  await frame.waitForSelector(active('air'));
  await frame.click(action('clear'));
  await page.waitForSelector('button[name=skin][aria-label$="Air"]');
  await page.click('button[name=skin]');
  await page.waitForSelector('#skin-opt-air');
  assert.equal(await page.$('#skin-opt-harbor'), null);
  await page.keyboard.press('Escape');
}

/** Clearing one builder must leave the other builder's applied changes intact. */
async function checkEditors(page, slug) {
  await open(page, colors, 'classic');
  await page.type('#colorway-builder-name', 'studio-draft');
  const draft = await page.$eval(
    '[data-colorway-builder-specimen=light] ' + cta,
    measure,
  );
  await page.click(colorAction('apply'));
  const canvas = '#storybook-root ' + cta;
  await open(page, 'components-cta--cta', slug, 'classic');
  const both = await expectPaint(page, canvas, 'draft');
  assert.equal(both.heading, draft.heading);
  await open(page, colors, 'classic');
  await page.click(colorAction('clear'));
  await open(page, 'components-cta--cta', slug, 'classic');
  const skinOnly = await expectPaint(page, canvas, 'draft');
  assert.notEqual(skinOnly.heading, both.heading);
  await open(page, colors, 'classic');
  await page.click(colorAction('apply'));
  await open(page, builder, slug, 'classic');
  assert.equal((await page.$eval(specimen, measure)).heading, both.heading);
  await page.click(action('clear'));
  await open(page, 'components-cta--cta', 'classic');
  const colorOnly = await expectPaint(page, canvas, 'default');
  assert.equal(colorOnly.heading, both.heading);
}

/** Start over only after confirmation, then stress both builders at narrow widths. */
async function checkNarrowBuilder(page) {
  await open(page, builder, 'classic');
  page.once('dialog', (dialog) => dialog.dismiss());
  await page.click(action('reset'));
  assert.equal(await page.$eval(name, (el) => el.value), 'Maple Grove');
  page.once('dialog', (dialog) => dialog.accept());
  await page.click(action('reset'));
  assert.equal(await page.$eval(name, (el) => el.value), '');
  await page.setViewport({ width: 320, height: 800 });
  await enter(page, name, 'Atlas');
  await enter(page, field('--space-16'), '64');
  await page.focus(action('apply'));
  await page.keyboard.press('Enter');
  await open(page, colors, 'atlas', 'classic');
  const tuning = '[data-colorway-builder-tuning]';
  await openGroup(page, tuning);
  const size = await page.$eval(tuning + ' summary', (summary) => {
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
  await page.setViewport({ width: 1280, height: 800 });
  await page.emulateMediaFeatures([
    { name: 'prefers-reduced-motion', value: 'reduce' },
  ]);
  const download = await downloadLinks(page, folder, action);
  await checkElevation(page);
  // A direct Canvas URL has no manager to redraw the controls.
  await open(page, builder);
  await page.click(skin('classic'));
  await page.waitForSelector(active('classic'));
  assert.equal(await page.$(field('--glass-blur')), null);
  await page.click(skin('air'));
  await page.waitForSelector(active('air'));
  await page.waitForSelector(field('--glass-blur'));
  for (const parent of ['air', 'classic']) {
    await open(page, builder, parent);
    const slug = await controls(page, parent);
    await transfer(page, download, parent, slug);
    const otherTab = await browser.newPage();
    await open(otherTab, 'components-cta--cta', parent);
    await expectPaint(otherTab, '#storybook-root ' + cta, 'default');
    await otherTab.close();
    await checkNavigation(page, parent, slug);
    if (parent === 'air') {
      await checkJoinedEdges(page);
      await checkToolbar(page);
      await page.evaluate(() =>
        localStorage.removeItem('emulsify-skin-builder:/'),
      );
    } else {
      await checkEditors(page, slug);
      await checkNarrowBuilder(page);
    }
    console.log(
      'Skin Builder passed from ' +
        parent +
        ' in Canvas and Docs, across colorways, exports and reloads.',
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await server.close();
  await rm(folder, { recursive: true, force: true });
}
