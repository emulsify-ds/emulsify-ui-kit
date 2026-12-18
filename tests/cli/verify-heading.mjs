/** @file Check Air's H1 sizes when Base loads after the component. */
import assert from 'node:assert/strict';
import { launch } from 'puppeteer';
import { startPaletteServer } from '../../scripts/storybook-globals.mjs';

const server = await startPaletteServer('.out');
let browser;
try {
  browser = await launch();
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });
  for (const [size, expected] of [
    ['match', '48px'],
    ['h4', '26px'],
    ['display', '64px'],
  ]) {
    const url = new URL('/iframe.html', server.baseUrl);
    url.search = new URLSearchParams({
      id: 'components-typography-heading--heading',
      viewMode: 'story',
      globals: 'skin:air',
      args: 'heading__level:1;headingSize:' + size,
    });
    await page.goto(url.href);
    const selector = '#storybook-root h1.heading';
    await page.waitForSelector(selector, { visible: true });
    // Reproduce the problematic order even if the bundler changes its order.
    await page.addStyleTag({ path: 'dist/css/src/base/base.css' });
    const actual = await page.$eval(selector, (heading) => {
      const style = getComputedStyle(heading);
      return [style.fontSize, style.marginTop, style.marginBottom];
    });
    assert.deepEqual(actual, [expected, '0px', '0px'], 'H1 styled as ' + size);
  }
  console.log('Verified Air H1, H4 and Display sizes with Base loaded last.');
} finally {
  await browser?.close();
  await server.close();
}
