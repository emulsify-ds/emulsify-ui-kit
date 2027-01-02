/**
 * @file Exercise the real Storybook manager and the first frame of each preview.
 */
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { launch } from 'puppeteer';
import { fullPageStories } from './full-page-examples.mjs';
import { highlightTags } from './storybook-cases.mjs';
import { startPaletteServer } from './storybook-globals.mjs';
import { installedColorways } from '../src/util/storybook-colorways.js';

const { selected, items } = installedColorways;
const first = items.at(-1);
const second = items[1] ?? selected;

/** Observe paints in the preview iframe, without relying on the manager's state. */
function watchPreview() {
  if (window !== window.top) return;
  window.__kitPaints = [];
  function sample() {
    const doc = document.querySelector(
      '#storybook-preview-iframe',
    )?.contentDocument;
    const node = doc?.querySelector('.js-container');
    if (node?.getClientRects().length) {
      const css = doc.defaultView.getComputedStyle(node);
      const value = [
        node.dataset.componentColorway,
        css.colorScheme,
        doc.head.dataset.emulsifySkin,
        css.getPropertyValue('--clr-body').trim(),
      ].join('|');
      if (window.__kitPaints.at(-1) !== value) window.__kitPaints.push(value);
    }
    requestAnimationFrame(sample);
  }
  requestAnimationFrame(sample);
}

/** Select from Storybook's own menu and verify the requested choice is installed. */
async function select(page, label, value) {
  const menu = await page.waitForSelector(`button[aria-label^="${label} "]`);
  await menu.click();
  const item = await page.waitForSelector(
    `[role="option"][id$="-opt-${value}"]`,
    { visible: true },
  );
  await item.click();
}

const colorway = (item, mode) =>
  item.value === 'system' ? mode : item.value + ' ' + mode;

/** Wait for the expected Twig output, then check first paint and the settled scope. */
async function expectFrame(page, item, mode, skin, firstPaint = false) {
  const frame = await page.waitForFrame((candidate) =>
    candidate.url().includes('/iframe.html?'),
  );
  const expected = colorway(item, mode);
  await page.waitForFunction(
    (prefix) => window.__kitPaints?.at(-1)?.startsWith(prefix),
    {},
    [expected, mode, skin, ''].join('|'),
  );
  const frames = await page.evaluate(() => window.__kitPaints);
  const { selection, scheme, color } = await frame.evaluate(() => {
    const node = document.querySelector('.js-container');
    const css = getComputedStyle(node);
    return {
      selection: node.dataset.componentColorway,
      scheme: css.colorScheme,
      color: css.getPropertyValue('--clr-body').trim(),
    };
  });
  assert.equal(selection, expected);
  assert.equal(scheme, mode);
  assert.ok(color);
  const settled = [expected, mode, skin, color].join('|');
  if (firstPaint)
    assert.deepEqual(
      frames,
      [settled],
      'The first visible frame must match the final selection',
    );
  assert.equal(frames.at(-1), settled);
  return frame;
}

/** Ordinary stories have a single toolbar-controlled Container. */
async function expectPreview(...args) {
  const frame = await expectFrame(...args);
  const scopes = await frame.$$('.js-container');
  assert.equal(scopes.length, 1, 'Use just one Container for the preview');
  return frame;
}

/** CTA Docs has one toolbar-controlled Container per story, in Twig-first order. */
async function expectCtaDocs(page, item, mode, skin, firstPaint = false) {
  const frame = await expectFrame(page, item, mode, skin, firstPaint);
  const expected = colorway(item, mode);
  await frame.waitForSelector(
    `#story--components-cta--react-inner .js-container[data-component-colorway="${expected}"] a.cta`,
  );
  const previews = await frame.$$eval('.js-container', (nodes) =>
    nodes.map((node) => [
      node.closest('[id^="story--"]').id,
      node.dataset.componentColorway,
      getComputedStyle(node).colorScheme,
    ]),
  );
  assert.deepEqual(previews, [
    ['story--components-cta--cta--primary-inner', expected, mode],
    ['story--components-cta--react-inner', expected, mode],
  ]);
  return frame;
}

// Check what Storybook actually displays. React docgen can add unwanted
// controls even when the story source declares only curated argTypes.
const appearance = ['APPEARANCE', 'CTA Style', 'Size', 'CTA Icon'];
const sharedRows = ['CONTENT', 'Text', 'BEHAVIOR', 'CTA Element'];
const linkControls = [...appearance, ...sharedRows, 'Open in New Tab'];

async function controlLabels(page, table = 'table:has(#control-ctaStyle)') {
  return page.$$eval(table + ' tbody tr', (rows) =>
    rows.map((row) => row.cells[0].innerText.split('\n').at(-1)),
  );
}

const icons = readdirSync('assets/icons')
  .filter((file) => file.endsWith('.svg'))
  .map((file) => file.slice(0, -4))
  .sort();

/** Verify the real gallery artwork and the code each filename copies. */
async function checkIconTables(page, open, globals) {
  await open('docs/components-icon--docs', globals);
  const frame = await page.waitForFrame((candidate) =>
    candidate.url().includes('/iframe.html?'),
  );
  for (const story of ['icon', 'react']) {
    const label = await page.waitForSelector(
      `[data-item-id="components-icon--${story}"]`,
    );
    assert.equal(
      await label.evaluate((node) => node.innerText),
      story === 'icon' ? 'Twig' : 'React',
    );
    const rows = `[id^="story--components-icon--${story}"] .sb-icon-table tbody tr`;
    await frame.waitForFunction(
      (selector, count) =>
        document.querySelectorAll(selector + ' svg path').length === count,
      {},
      rows,
      icons.length,
    );
    const entries = await frame.$$eval(rows, (nodes) =>
      nodes.map((node) => {
        const button = node.querySelector('.js-copy-trigger');
        return [button.textContent.trim(), button.dataset.usage];
      }),
    );
    assert.deepEqual(
      entries.map(([name]) => name),
      icons,
    );
    for (const [name, code] of entries) {
      if (story === 'icon') assert.ok(code.includes(`icon__name: '${name}'`));
      else assert.equal(code, `<Icon name="${name}" decorative />`);
    }
  }
}

/** Compare the busy slot with an actual icon, then activate the mounted button. */
async function checkBusy(page, frame) {
  const button = '#storybook-root form button.cta';
  const width = await frame.$eval(button, (node) => node.offsetWidth);
  const toggle = () => page.$eval('#control-busy', (input) => input.click());
  await toggle();
  await page.waitForSelector('#control-ctaIcon', { hidden: true });
  await frame.waitForSelector(button + '[data-cta-busy]');
  await toggle();
  await page.waitForSelector('#control-ctaIcon');
  assert.equal(
    await page.$eval('#control-ctaIcon', (input) => input.value),
    'Calendar',
  );
  await page.select('#control-ctaIcon', 'None');
  await page.waitForSelector('#control-cta__icon_position', { hidden: true });
  await frame.waitForSelector(button + ':not(:has(.cta__icon))');
  await toggle();
  await page.waitForSelector('#control-cta__icon_position');
  await page.select('#control-cta__icon_position', 'Left');
  await frame.waitForSelector(
    button + '[data-cta-busy] > .cta__icon:first-child',
  );
  assert.deepEqual(
    await frame.$eval(button, (node) => {
      const indicator = getComputedStyle(node, '::after');
      return [node.offsetWidth, indicator.position, indicator.order];
    }),
    [width, 'static', '-1'],
  );
  assert.deepEqual(await controlLabels(page), [
    'APPEARANCE',
    'CTA Style',
    'Size',
    'Icon Position',
    ...sharedRows,
    'Button Type',
    'Busy',
  ]);
  await toggle();
  await page.waitForSelector('#control-cta__icon_position', { hidden: true });
  const action = await frame.waitForSelector(
    button + ':not([data-cta-busy]):not(:has(.cta__icon))',
  );
  await action.focus();
  await page.keyboard.press('Enter');
  await frame.waitForFunction(
    () =>
      document.querySelector('#storybook-root form [role=status]')
        ?.textContent === 'Loading',
  );
  await frame.waitForSelector(button + ':not([data-cta-busy])');
  assert.ok(
    await action.evaluate(
      (node) =>
        document.activeElement === node && !node.querySelector('.cta__icon'),
    ),
  );
}

/** Disabled must stop activation on both kinds of CTA, including after Busy. */
async function checkDisabled(page, frame) {
  const style = '#control-ctaStyle';
  const button = '#storybook-root form button.cta';
  await page.select('#control-cta__button_type', 'Submit');
  await page.$eval('#control-busy', (input) => input.click());
  await frame.waitForSelector(button + '[type=submit][data-cta-busy]');
  await page.select(style, 'Disabled');
  await page.waitForSelector('#control-busy', { hidden: true });
  await page.waitForSelector('#control-ctaIcon');
  const action = await frame.waitForSelector(
    button + '[type=submit]:disabled:not([data-cta-busy])',
  );
  assert.ok(
    await action.evaluate((node) => {
      node.focus();
      node.click();
      return (
        document.activeElement !== node && !node.hasAttribute('data-cta-busy')
      );
    }),
  );
  await page.select(style, 'Primary');
  await page.waitForSelector('#control-busy');
  await frame.waitForSelector(button + ':enabled:not([data-cta-busy])');

  await page.select('#control-cta__element', 'Link');
  await page.waitForSelector('#control-cta__open_in_new_tab');
  await page.$eval('#control-cta__open_in_new_tab', (input) => input.click());
  const link = '#storybook-root a.cta';
  await frame.waitForSelector(link + '[href][target=_blank]');
  await page.select(style, 'Disabled');
  await page.waitForSelector('#control-cta__open_in_new_tab', { hidden: true });
  await frame.waitForSelector(
    link + '[role=link][aria-disabled=true]:not([href]):not([target])',
  );
  assert.deepEqual(await controlLabels(page), [...appearance, ...sharedRows]);
  await page.select(style, 'Primary');
  await frame.waitForSelector(
    link + '[href][target=_blank]:not([aria-disabled])',
  );
}

async function checkCtaControls(page, open, globals) {
  for (const story of ['cta', 'react']) {
    await open('story/components-cta--' + story, globals);
    const label = await page.waitForSelector(
      `[data-item-id="components-cta--${story}"]`,
    );
    assert.equal(
      await label.evaluate((node) => node.innerText),
      story === 'cta' ? 'Twig' : 'React',
    );
    await page.waitForSelector('#control-cta__open_in_new_tab');
    assert.deepEqual(await controlLabels(page), linkControls, story);
    const options = await page.$$eval('#control-ctaIcon option', (nodes) =>
      nodes.map((node) => node.value),
    );
    assert.deepEqual(options, [
      'Choose option...',
      'None',
      ...icons.map((name) =>
        name
          .replaceAll(/[-_]/gu, ' ')
          .replaceAll(/\b[a-z]/gu, (letter) => letter.toUpperCase()),
      ),
    ]);
    await page.select('#control-ctaIcon', 'Calendar');
    await page.waitForSelector('#control-cta__icon_position');
    await page.select('#control-cta__element', 'Button');
    await page.waitForSelector('#control-busy');
    const frame = await page.waitForFrame((candidate) =>
      candidate.url().includes('/iframe.html?'),
    );
    await frame.waitForSelector(
      '#storybook-root form button.cta svg.cta__icon',
    );
    assert.deepEqual(
      await controlLabels(page),
      [...appearance, 'Icon Position', ...sharedRows, 'Button Type', 'Busy'],
      story,
    );
    await checkBusy(page, frame);
    await checkDisabled(page, frame);
  }
}

/** Read the page frame and all local selections in document order. */
async function pageSelections(frame) {
  await frame.waitForSelector('#storybook-root main');
  return frame.$$eval('#storybook-root [data-component-colorway]', (nodes) =>
    nodes.map((node) => node.dataset.componentColorway),
  );
}

/** Let the Hero inherit temporarily and check that its neighbors don't repaint. */
async function checkNeighbors(frame) {
  const { before, after, original, inherited } = await frame.evaluate(() => {
    const hero = document.querySelector('#section-home-introduction');
    const colors = (node) => {
      const css = getComputedStyle(node);
      return ['--clr-body', '--clr-background', '--clr-focus'].map((role) =>
        css.getPropertyValue(role).trim(),
      );
    };
    const neighbors = () =>
      ['header', '#section-collaboration .grid', 'footer'].map((selector) =>
        colors(document.querySelector(selector)),
      );
    const before = neighbors();
    const original = colors(hero);
    const scope = hero.getAttributeNode('data-component-colorway');
    hero.removeAttributeNode(scope);
    const inherited = colors(hero);
    const after = neighbors();
    hero.setAttributeNode(scope);
    return { before, after, original, inherited };
  });
  assert.notDeepEqual(original, inherited, 'Hero must change color');
  assert.deepEqual(after, before, 'Changing the Hero must stay local');
}

/** Direct links, reload and skin switches preserve a full page's own scopes. */
async function checkFullPages(page, open) {
  const direct = `colorway:${second.value};colorwayVariation:dark;skin:classic`;
  const pages = new Map();
  for (const id of fullPageStories) {
    await open('story/' + id, direct);
    const frame = await expectFrame(page, selected, 'light', 'classic', true);
    for (const label of [selected.title, 'Variation Light']) {
      const locked = await page.waitForSelector(
        `button[aria-label="Container Colorway ${label}"][aria-disabled="true"]`,
        { visible: true },
      );
      if (id === 'examples-home--home') {
        for (const key of ['Enter', 'Space', 'ArrowDown']) {
          await locked.press(key);
          assert.equal(await locked.evaluate((el) => el.ariaExpanded), 'false');
        }
      }
    }
    const scopes = await pageSelections(frame);
    pages.set(id, scopes);
    if (id === 'examples-home--home') await checkNeighbors(frame);
    for (const skin of ['none', 'air']) {
      await select(page, 'Preview an installed skin', skin);
      await expectFrame(page, selected, 'light', skin);
      assert.deepEqual(await pageSelections(frame), scopes, id + ' in ' + skin);
    }
  }
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expectFrame(page, selected, 'light', 'air', true);

  // Returning through the sidebar must recover the user's original dark choice.
  await page.focus('[data-item-id="components-tags"]');
  await page.keyboard.press('ArrowRight');
  const tags = await page.waitForSelector(
    `[data-item-id="${highlightTags.id}"]`,
  );
  await tags.press('Enter');
  const preview = await expectPreview(page, second, 'dark', 'air');
  await preview.waitForSelector('#storybook-root .tags');
  const url = new URL(page.url());
  url.searchParams.set('args', highlightTags.args);
  await page.goto(url.href, { waitUntil: 'domcontentloaded' });
  const accents = await expectPreview(page, second, 'dark', 'air', true);
  await accents.waitForSelector('#storybook-root [data-tag-color="highlight"]');
  await select(page, 'Container Colorway', first.value);
  await expectPreview(page, first, 'dark', 'air');
  await select(page, 'Container Colorway Variation', 'light');
  await expectPreview(page, first, 'light', 'air');

  await open('docs/examples-event-page--docs', direct);
  const event = 'examples-event-page--event-page';
  const embedded = await page.waitForFrame((frame) =>
    frame.url().includes('id=' + event),
  );
  assert.deepEqual(await pageSelections(embedded), pages.get(event));
}

/** Only a control outside the panel needs its own lens on the same ground. */
async function expectGlass(frame, skin) {
  const panel = '.banner__content';
  const control = panel + ' .cta[data-cta-variant="primary"]';
  await frame.waitForSelector(control, { visible: true });
  const [large, grouped, small] = await frame.$eval(
    control,
    (cta, selector) => {
      const content = cta.closest(selector);
      const standalone = cta.cloneNode(true);
      content.after(standalone);
      const filters = [content, cta, standalone].map(
        (node) => getComputedStyle(node).backdropFilter,
      );
      standalone.remove();
      return filters;
    },
    panel,
  );
  assert.equal(grouped, 'none');
  assert.equal(await frame.$('#emulsify-lens, #emulsify-lens-large'), null);
  if (skin !== 'air') {
    assert.doesNotMatch(large + small, /refraction\.svg/u);
    return;
  }
  const url = new URL('./dist/assets/air/refraction.svg', frame.url());
  assert.ok(
    large.startsWith(`url("${url}#emulsify-lens-large") blur(14px)`),
    large,
  );
  assert.ok(small.startsWith(`url("${url}#emulsify-lens") blur(10px)`), small);
}

const server = await startPaletteServer('.out');
let browser;
try {
  browser = await launch({
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const filters = new Set();
  page.on('response', (response) => {
    const url = new URL(response.url());
    if (!url.pathname.endsWith('/refraction.svg')) return;
    if (!response.ok()) errors.push(response.url());
    filters.add(url.pathname);
  });
  await page.setViewport({ width: 1440, height: 900 });
  await page.evaluateOnNewDocument(watchPreview);
  const open = (path, globals) =>
    page.goto(`${server.baseUrl}/?path=/${path}&globals=${globals}`, {
      waitUntil: 'domcontentloaded',
    });
  const direct = `colorway:${first.value};colorwayVariation:dark;skin:classic`;
  await open('story/components-cta--cta', direct);
  await expectPreview(page, first, 'dark', 'classic', true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expectPreview(page, first, 'dark', 'classic', true);
  await select(page, 'Container Colorway', second.value);
  await expectPreview(page, second, 'dark', 'classic');
  await select(page, 'Container Colorway Variation', 'light');
  await expectPreview(page, second, 'light', 'classic');
  await select(page, 'Preview an installed skin', 'none');
  const canvas = await expectPreview(page, second, 'light', 'none');
  // Storybook virtualizes the treegrid. Bring Typography into the rendered
  // rows before expanding it, without navigating away from the CTA story.
  await page.focus('[data-item-id="components-cta--cta"]');
  await page.keyboard.press('End');
  for (const id of ['components-typography', 'components-typography-heading']) {
    const group = await page.waitForSelector(`[data-item-id="${id}"]`);
    await group.press('ArrowRight');
  }
  const heading = await page.waitForSelector(
    '[data-item-id="components-typography-heading--heading"]',
  );
  await heading.press('Enter');
  await page.waitForFunction(() =>
    location.search.includes('components-typography-heading--heading'),
  );
  // CTA and Heading share a paint signature. Wait for the new story to mount
  // before reading its Container, even when the manager URL has changed.
  await canvas.waitForSelector('#storybook-root .js-container .heading', {
    visible: true,
  });
  await expectPreview(page, second, 'light', 'none');
  await select(page, 'Preview an installed skin', 'air');
  await expectPreview(page, second, 'light', 'air');
  await checkIconTables(page, open, direct);
  await checkCtaControls(page, open, direct);
  await open('docs/components-cta--docs', direct);
  const docs = await expectCtaDocs(page, first, 'dark', 'classic', true);
  const table = '#storybook-docs .docblock-argstable';
  await docs.waitForSelector(table);
  assert.deepEqual(await controlLabels(docs, table), linkControls, 'CTA Docs');
  await select(page, 'Container Colorway Variation', 'light');
  await expectCtaDocs(page, first, 'light', 'classic');
  await open(
    'story/components-banner--banner',
    'colorway:retired;colorwayVariation:removed;skin:retired;brand:retired;lens:off',
  );
  const banner = await expectPreview(page, selected, 'light', 'air', true);
  await expectGlass(banner, 'air');
  assert.equal(await page.$('button[aria-label*="edge refraction"]'), null);
  for (const skin of ['classic', 'none', 'air']) {
    await select(page, 'Preview an installed skin', skin);
    await expectGlass(await expectPreview(page, selected, 'light', skin), skin);
  }
  await open('docs/components-banner--docs', 'skin:air');
  const bannerDocs = await expectPreview(page, selected, 'light', 'air');
  await expectGlass(bannerDocs, 'air');
  await checkFullPages(page, open);
  assert.deepEqual([...filters], ['/dist/assets/air/refraction.svg']);
  assert.deepEqual(errors, []);
  console.log(
    'Canvas, Docs, first frames, full-page locks, reload, stale URLs, story and skin switches passed.',
  );
} finally {
  await browser?.close();
  await server.close();
}
