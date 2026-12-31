/** @file Compare the active CMS theme with the kit's actual Storybook previews. */
import assert from 'node:assert/strict';
import { launch } from 'puppeteer';
import {
  startPaletteServer,
  storybookGlobals,
} from '../../scripts/storybook-globals.mjs';

const [platform, url, directory] = process.argv.slice(2);
assert.ok(['drupal', 'wordpress'].includes(platform) && url && directory);
const skin = process.env.EMULSIFY_SKIN || 'air';
const globals = storybookGlobals({
  skin,
  colorway: 'system',
  variation: 'light',
});
const stories = [
  ['page-title--page-title', '.page-title__heading'],
  ['typography-heading--heading', 'h1.heading:not(.page-title__heading)'],
  ['cta--cta', 'a.cta--primary'],
  ['cta--cta', 'button.cta--primary', 'cta__element:button'],
  ['accordion--accordion', '.js-accordion__toggle'],
  ['teaser--teaser', '.teaser__heading-link'],
  ['forms-search--search', '.search__input'],
  ['tags--tags', 'a.tags__link'],
  ['status--status', '.status__message'],
];

/** Wait for the intended element and its fonts, including on a direct story visit. */
async function measure(page, selector) {
  await page.waitForSelector(selector, { visible: true });
  return page.$eval(selector, async (element) => {
    await document.fonts.ready;
    const style = getComputedStyle(element);
    return {
      fontFamily: style.fontFamily,
      fontSize: style.fontSize,
      color: style.color,
      backgroundColor: style.backgroundColor,
      backgroundImage: style.backgroundImage,
      textDecoration: style.textDecoration,
      padding: style.padding,
    };
  });
}

const server = await startPaletteServer(directory);
let browser;
try {
  browser = await launch({
    headless: process.env.EMULSIFY_TEST_HEADED !== '1',
    defaultViewport: { width: 1280, height: 900 },
  });
  const cms = await browser.newPage();
  const preview = await browser.newPage();
  const errors = [];
  for (const page of [cms, preview]) {
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('response', (response) => {
      if (response.status() >= 400)
        errors.push(`${response.status()} ${response.url()}`);
    });
    await page.emulateMediaFeatures([
      { name: 'prefers-color-scheme', value: 'light' },
      { name: 'prefers-reduced-motion', value: 'reduce' },
    ]);
  }
  const response = await cms.goto(url);
  assert.equal(response.status(), 200, url);
  for (const [story, selector, args] of stories) {
    const params = new URLSearchParams({
      id: 'components-' + story,
      viewMode: 'story',
      globals,
    });
    if (args) params.set('args', args);
    await preview.goto(`${server.baseUrl}/iframe.html?${params}`);
    await preview.waitForSelector(`head[data-emulsify-skin="${skin}"]`);
    const expected = await measure(preview, '#storybook-root ' + selector);
    const actual = await measure(cms, '#main-content ' + selector);
    for (const [prop, value] of Object.entries(expected)) {
      if (actual[prop] !== value)
        errors.push(
          `${selector} ${prop} — ${platform} ${actual[prop]}, Storybook ${value}`,
        );
    }
  }
  if (platform === 'drupal') {
    // A site with the competing CSS removed would also match Storybook.
    const sheets = await cms.evaluate(() =>
      Array.from(
        document.styleSheets,
        (sheet) => sheet.href && new URL(sheet.href).pathname,
      ),
    );
    for (const file of ['normalize', 'parent']) {
      if (!sheets.some((path) => path?.endsWith('/platform/' + file + '.css')))
        errors.push(`Missing Drupal platform stylesheet: ${file}`);
    }
  } else {
    const styles = await cms.evaluate(
      () =>
        document.querySelector('#emulsify-platform-styles-inline-css')
          ?.textContent,
    );
    if (!/@layer emulsify\.platform\s*\{[^}]*--wp--preset--/.test(styles))
      errors.push('Missing WordPress global styles in the platform layer');
    const button = await measure(cms, '.wp-block-button .wp-element-button');
    if (button.backgroundColor === 'rgba(0, 0, 0, 0)')
      errors.push('WordPress core Button lost its background fill');
  }
  if (errors.length) throw new Error(errors.join('\n'));
  console.log(
    `All ${stories.length} ${platform} samples match Storybook (${skin}).`,
  );
} finally {
  await browser?.close();
  await server.close();
}
