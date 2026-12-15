/**
 * @file Exercise the editors in an essentials-only standalone Storybook.
 * Run via stdin from the starter root to resolve Core and Puppeteer there.
 */
import assert from 'node:assert/strict';
import { launch } from 'puppeteer';

const core = import.meta.resolve('@emulsify/core/package.json');
const { startStorybookServer } = await import(
  new URL('./scripts/a11y.js', core)
);
const server = await startStorybookServer('.out');
const settings = {
  editor: 'skin-settings',
  hook: 'skin-token',
  token: '--r-md',
  value: '1.125rem',
};
const palette = {
  editor: 'colorway-builder',
  hook: 'token',
  token: '--pal-support-900',
  value: '#223344',
};

async function checkEditors(context, skin) {
  const page = await context.newPage();
  await page.setViewport({ width: 320, height: 640 });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('requestfailed', (request) => errors.push(request.url()));
  page.on('response', (response) => {
    if (response.status() >= 400)
      errors.push(response.status() + ' ' + response.url());
  });
  await context.setPermission(
    server.baseUrl,
    { permission: { name: 'clipboard-read' }, state: 'granted' },
    { permission: { name: 'clipboard-write' }, state: 'granted' },
  );

  async function open(editor) {
    await page.goto(
      `${server.baseUrl}/iframe.html?viewMode=story&id=guides-${editor}--${editor}&globals=skin:${skin}`,
    );
    await page.waitForSelector(`head[data-emulsify-skin="${skin}"]`);
    await page.waitForSelector(`.js-${editor}[data-ready]`);
    const ids = await page.$$eval('#storybook-root [id]', (nodes) =>
      nodes.map((node) => node.id),
    );
    assert.equal(new Set(ids).size, ids.length, `Unique IDs in ${editor}`);
  }

  const edits = skin === 'none' ? [palette] : [settings, palette];
  if (skin === 'none') {
    await open(settings.editor);
    assert.ok(await page.$('[data-skin-settings-action="apply"]:disabled'));
    assert.ok(await page.$('[data-skin-settings-transfer][hidden]'));
  }
  for (const { editor, hook, token, value } of edits) {
    await open(editor);
    await page.$eval(`[data-${hook}="${token}"]`, (input) => {
      // Disclosure is optional. Open the nested native groups in this install.
      let group = input.closest('details');
      while (group) {
        group.open = true;
        group = group.parentElement.closest('details');
      }
      input.select();
    });
    await page.keyboard.type(value);
    await page.click(`.cta[data-${editor}-action="apply"]`);
    await page.click(`.cta[data-${editor}-action="copy-css"]`);
    await page.waitForFunction(() =>
      document
        .querySelector('#storybook-copy-status')
        ?.textContent.includes('Copied'),
    );
    const css = await page.evaluate(() => navigator.clipboard.readText());
    assert.ok(
      css.includes(`${token}: ${value};`),
      `Missing ${token} in copied CSS`,
    );
    assert.deepEqual(errors, []);
  }

  // Skin Settings shows its draft, so check both saved previews in the Builder.
  await page.reload();
  await page.waitForSelector('.js-colorway-builder[data-ready]');
  for (const { token, value } of edits) {
    const applied = await page.evaluate(
      (name) =>
        getComputedStyle(document.documentElement)
          .getPropertyValue(name)
          .trim(),
      token,
    );
    assert.equal(applied, value, `Applied ${token} after reload`);
  }
  assert.deepEqual(errors, []);
  console.log(
    `Verified essentials-only editor previews and clipboard CSS for ${skin}.`,
  );
}

let browser;
try {
  browser = await launch({
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  for (const skin of ['air', 'classic', 'none']) {
    const context = await browser.createBrowserContext();
    await checkEditors(context, skin);
    await context.close();
  }
} finally {
  await browser?.close();
  await server.close();
}
