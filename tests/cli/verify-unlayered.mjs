/** @file Compare unlayered Storybook surfaces with standalone application CSS. */
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { launch } from 'puppeteer';
import { startPaletteServer } from '../../scripts/storybook-globals.mjs';

const [, , built, references] = process.argv;
const skins = ['none', 'classic', 'air'];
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

async function reference(page, skin) {
  await page.setContent(
    '<main data-component-colorway="light"><h1 class="heading heading--h4" data-heading-style="h4">Heading</h1></main>',
  );
  for (const file of ['base.css', 'layout.css', 'heading.css']) {
    await page.addStyleTag({ path: join(references, skin, file) });
  }
  const values = await page.$eval(selector, measure);
  assert.equal(values.body, 'CanvasText');
  return values;
}

const server = await startPaletteServer('.out');
let browser;
try {
  browser = await launch();
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  const expected = {};
  for (const skin of skins) expected[skin] = await reference(page, skin);

  async function open(id, requested, mode) {
    const url = new URL(mode ? '/' : '/iframe.html', server.baseUrl);
    url.search = new URLSearchParams({
      ...(mode ? { path: '/' + mode + '/' + id } : { id, viewMode: 'story' }),
      globals: 'skin:' + requested + ';colorway:system;colorwayVariation:light',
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
      });
    }
    const target = specimen ? '#unlayered-heading-probe' : selector;
    await frame.waitForSelector(target, { visible: true });
    const actual = await frame.$eval(target, measure);
    const skin = await frame.evaluate(() => document.head.dataset.emulsifySkin);
    console.log(built, surface, skin, actual);
    assert.deepEqual(
      actual,
      expected[skin],
      surface + ' must match standalone ' + skin,
    );
    assert.equal(skin, built, surface + ' must use the built skin');
  }

  for (const skin of skins) {
    await check(await open(heading, skin), 'Direct ' + skin);
  }

  const canvas = await open(heading, stale, 'story');
  await check(canvas, 'Canvas');
  const trigger = await page.waitForSelector('button[aria-label*="skin" i]', {
    visible: true,
  });
  assert.match(
    await trigger.evaluate((button) => button.ariaLabel),
    /unlayered/i,
  );
  await trigger.focus();
  await page.keyboard.press('Enter');
  await page.waitForSelector('[role="listbox"] [role="option"]', {
    visible: true,
  });
  const choices = await page.$$eval(
    '[role="listbox"] [role="option"]',
    (options) => options.map((item) => item.id.split('-opt-').at(-1)),
  );
  assert.deepEqual(choices, [built]);
  await page.keyboard.press('Enter');
  await check(canvas, 'Toolbar');

  await check(
    await open('components-typography-heading--docs', stale, 'docs'),
    'Docs',
    '#storybook-docs .docs-story .js-container .heading',
  );
  for (const editor of ['colorway-builder', 'skin-settings']) {
    const frame = await open('guides-' + editor + '--' + editor, stale);
    await check(
      frame,
      editor,
      '.js-' +
        editor +
        '[data-ready] [data-colorway-builder-specimen] .heading',
    );
    if (editor === 'skin-settings') {
      const choices = await frame.$$eval(
        '[data-skin-settings-skin] option',
        (options) => options.map((item) => item.value),
      );
      assert.deepEqual(choices, [built]);
    }
  }
} finally {
  await browser?.close();
  await server.close();
}
