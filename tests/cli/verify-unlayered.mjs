/** @file Compare unlayered Storybook surfaces with standalone application CSS. */
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { launch } from 'puppeteer';
import { startPaletteServer } from '../../scripts/storybook-globals.mjs';
import { createColorway } from '../../src/util/colorway-recipe.js';
import { installedColorways } from '../../src/util/storybook-colorways.js';

const [, , built, references] = process.argv;
const labels = { none: 'Structure only', classic: 'Classic', air: 'Air' };
const skins = Object.keys(labels);
assert.ok(
  skins.includes(built) && references,
  'Pass the built skin and reference directory',
);
const heading = 'components-typography-heading--heading';
const args = 'heading__level:1;headingSize:h4';
const selector = 'h1.heading[data-heading-style="h4"]';
const stale = built === 'none' ? 'air' : 'none';

// The heading's own Container is the color scope. Reading document.body
// would miss a named colorway leaking into a System preview.
function measure(node) {
  const style = getComputedStyle(node);
  return {
    body: style.getPropertyValue('--clr-body').trim(),
    size: style.fontSize,
    weight: style.fontWeight,
  };
}

async function reference(page, skin, frame, target) {
  // Fluid headings in Docs and the builders can have a narrower query
  // container than the canvas. Give the standalone CSS the same space.
  const width = await frame.$eval(target, (node) => {
    const ruler = document.createElement('div');
    ruler.style.cssText =
      'position:absolute;visibility:hidden;inline-size:100cqi';
    node.before(ruler);
    const size = ruler.getBoundingClientRect().width;
    ruler.remove();
    return size;
  });
  await page.setContent(
    `<main data-component-colorway="light" style="container-type:inline-size;inline-size:${width}px"><h1 class="heading heading--h4" data-heading-style="h4">Heading</h1></main>`,
  );
  for (const file of ['base.css', 'layout.css', 'heading.css']) {
    await page.addStyleTag({ path: join(references, skin, file) });
  }
  const system = await page.$eval(selector, measure);
  assert.equal(system.body, 'CanvasText');
  // Check a named colorway separately from the independent Builder recipe.
  await page.$eval(
    'main',
    (scope, name) => {
      scope.dataset.componentColorway = name + ' light';
    },
    installedColorways.selected.value,
  );
  const named = await page.$eval(selector, measure);
  return { system, named };
}

const server = await startPaletteServer('.out');
let browser;
try {
  browser = await launch();
  const standalone = await browser.newPage();
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  await standalone.setViewport(page.viewport());

  async function open(id, requested, mode, colorway = 'system') {
    const url = new URL(mode ? '/' : '/iframe.html', server.baseUrl);
    url.search = new URLSearchParams({
      ...(mode ? { path: '/' + mode + '/' + id } : { id, viewMode: 'story' }),
      globals: `skin:${requested};colorway:${colorway};colorwayVariation:light`,
      ...(id === heading ? { args } : {}),
    });
    await page.goto(url.href, { waitUntil: 'domcontentloaded' });
    if (!mode) return page.mainFrame();
    return page.waitForFrame((frame) => frame.url().includes('/iframe.html?'));
  }

  async function check(frame, surface, specimen) {
    await frame.waitForSelector('head[data-emulsify-skin]');
    // Docs has its own default args. Editors start the specimen at H3.
    // Exercise the same H1 in their actual preview scope without changing globals.
    if (specimen) {
      await frame.waitForSelector(specimen);
      await frame.$eval(specimen, (node) => {
        const probe = document.createElement('h1');
        probe.id = 'unlayered-heading-probe';
        probe.className = 'heading heading--h4';
        probe.dataset.headingStyle = 'h4';
        probe.textContent = 'Heading';
        node.before(probe);
        // Keep the draft intact. Compare the surrounding System preview
        // in a second scope without the editor's inline overrides.
        if (node.closest('.js-colorway-builder')) {
          const scope = node.closest('[data-component-colorway]');
          const sibling = document.createElement('div');
          sibling.dataset.componentColorway = scope.dataset.componentColorway;
          const system = probe.cloneNode(true);
          system.id = 'unlayered-system-probe';
          sibling.append(system);
          scope.after(sibling);
        }
      });
    }
    const target = specimen ? '#unlayered-heading-probe' : selector;
    await frame.waitForSelector(target, { visible: true });
    const actual = await frame.$eval(target, measure);
    const skin = await frame.evaluate(() => document.head.dataset.emulsifySkin);
    console.log(built, surface, skin, actual);
    const expected = await reference(standalone, skin, frame, target);
    assert.deepEqual(
      actual,
      surface === 'colorway-builder'
        ? {
            ...expected.named,
            body: createColorway({ name: 'preview' }).roles.light.body,
          }
        : expected.system,
      surface + ' must match standalone ' + skin,
    );
    if (surface === 'colorway-builder') {
      const probe = '#unlayered-system-probe';
      assert.deepEqual(
        await frame.$eval(probe, measure),
        (await reference(standalone, skin, frame, probe)).system,
      );
    }
    assert.equal(skin, built, surface + ' must use the built skin');
  }

  for (const skin of skins) {
    await check(await open(heading, skin), 'Direct ' + skin);
  }

  const named = await open(
    heading,
    stale,
    undefined,
    installedColorways.selected.value,
  );
  await named.waitForSelector(selector, { visible: true });
  assert.deepEqual(
    await named.$eval(selector, measure),
    (await reference(standalone, built, named, selector)).named,
  );

  const canvas = await open(heading, stale, 'story');
  await check(canvas, 'Canvas');
  const trigger = await page.waitForSelector('button[aria-label*="skin" i]', {
    visible: true,
  });
  const explanation = await trigger.evaluate((button) => button.ariaLabel);
  assert.match(explanation, /unlayered/i);
  assert.ok(explanation.includes(labels[built]));
  await trigger.focus();
  const tooltip = await page.waitForSelector('[role="tooltip"]', {
    visible: true,
  });
  assert.equal(await tooltip.evaluate((node) => node.textContent), explanation);
  await page.keyboard.press('Enter');
  await page.waitForSelector('[role="listbox"] [role="option"]', {
    visible: true,
  });
  const choices = await page.$$eval(
    '[role="listbox"] [role="option"]',
    (options) =>
      options.map((item) => [item.textContent.trim(), item.ariaSelected]),
  );
  assert.deepEqual(choices, [[labels[built], 'true']]);
  await page.keyboard.press('Enter');
  await check(canvas, 'Toolbar');

  await check(
    await open('components-typography-heading--docs', stale, 'docs'),
    'Docs',
    '#storybook-docs .docs-story .js-container .heading',
  );
  await check(
    await open('guides-colorway-builder--colorway-builder', stale),
    'colorway-builder',
    '.js-colorway-builder[data-ready] [data-colorway-builder-specimen] .heading',
  );
  const builder = await open('guides-skin-builder--skin-builder', stale);
  const available = built !== 'none';
  await check(
    builder,
    'skin-builder',
    available
      ? '.js-skin-builder[data-ready] [data-skin-builder-specimen] .heading'
      : '[data-skin-builder-unavailable]',
  );
  const startingSkins = await builder.$$eval(
    '[data-skin-parent]:enabled',
    (options) => options.map((item) => item.dataset.skinParent),
  );
  assert.deepEqual(startingSkins, available ? [built] : []);
  if (available)
    assert.ok(
      await builder.$(
        '[data-skin-parent="' + built + '"][aria-pressed="true"]',
      ),
    );
  else
    assert.equal(
      await builder.$('[data-skin-builder-controls]:not([hidden])'),
      null,
    );
} finally {
  await browser?.close();
  await server.close();
}
