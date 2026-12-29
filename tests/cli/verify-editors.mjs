/**
 * @file Exercise the editors in an essentials-only standalone Storybook.
 * Run via stdin from the starter root to resolve Core and Puppeteer there.
 */
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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
const name = 'orchard-grove';
const seed = '#223344';
const builderAction = (action) =>
  `.cta[data-colorway-builder-action="${action}"]`;

/** Wait for expanded Disclosure content before focusing a field or action.
 * Essentials installs can use either Disclosure or the native fallback.
 */
async function focusVisible(page, selector) {
  await page.waitForFunction(
    (target) =>
      document.querySelector(target)?.checkVisibility({
        visibilityProperty: true,
        opacityProperty: true,
      }),
    {},
    selector,
  );
  await page.focus(selector);
}

/** Read the actual CSS download before the isolated browser context closes. */
async function downloadCss(page) {
  await page.click('[data-colorway-builder-exports] summary');
  await focusVisible(page, builderAction('download-css'));
  const downloadPath = await mkdtemp(join(tmpdir(), 'essentials-colorway-'));
  const cdp = await page.createCDPSession();
  const done = Promise.withResolvers();
  const timeout = setTimeout(
    () => done.reject(new Error('No CSS download')),
    10000,
  );
  try {
    await cdp.send('Browser.setDownloadBehavior', {
      behavior: 'allow',
      browserContextId: page.browserContext().id,
      downloadPath,
      eventsEnabled: true,
    });
    cdp.on('Browser.downloadProgress', ({ state }) => {
      if (state !== 'inProgress') done.resolve(state);
    });
    await page.keyboard.press('Enter');
    assert.equal(await done.promise, 'completed');
    return await readFile(join(downloadPath, name + '.css'), 'utf8');
  } finally {
    clearTimeout(timeout);
    await cdp.detach();
    await rm(downloadPath, { recursive: true, force: true });
  }
}

/** Compare both specimens and the session stylesheet with the downloaded file. */
async function checkRoles(page, css) {
  const differences = await page.evaluate(
    (source, slug) => {
      const exported = new CSSStyleSheet();
      exported.replaceSync(source);
      const applied = document.querySelector(
        'style[data-emulsify-colorway-preview]',
      ).sheet;
      const issues = [];
      for (const mode of ['light', 'dark']) {
        const probe = document.createElement('div');
        probe.dataset.componentColorway = slug + ' ' + mode;
        const match = (rule) => probe.matches(rule.selectorText);
        const rule = [...exported.cssRules].find(match);
        const preview = [...applied.cssRules].find(match);
        const specimen = document.querySelector(
          `[data-colorway-builder-specimen="${mode}"]`,
        );
        const colors = getComputedStyle(specimen);
        const scope = specimen.closest('[data-component-colorway]');
        for (const role of scope.style) {
          if (!role.startsWith('--clr-')) continue;
          const value = colors.getPropertyValue(role).trim();
          if (
            !value ||
            rule?.style.getPropertyValue(role).trim() !== value ||
            preview?.style.getPropertyValue(role).trim() !== value
          )
            issues.push(mode + ' ' + role);
        }
        if (
          !scope.style.getPropertyValue('--clr-highlight') ||
          !scope.style.getPropertyValue('--clr-inverse-highlight')
        )
          issues.push(mode + ' missing support colors');
      }
      return issues;
    },
    css,
    name,
  );
  assert.deepEqual(differences, []);
}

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

  await open(settings.editor);
  if (skin === 'none') {
    assert.ok(await page.$('[data-skin-settings-action="apply"]:disabled'));
    assert.ok(await page.$('[data-skin-settings-transfer][hidden]'));
  } else {
    const { editor, hook, token, value } = settings;
    const field = `[data-${hook}="${token}"]`;
    await page.$eval(field, (input) => {
      // Disclosure is optional. Open the nested native groups in this install.
      let group = input.closest('details');
      while (group) {
        group.open = true;
        group = group.parentElement.closest('details');
      }
    });
    await focusVisible(page, field);
    await page.$eval(field, (input) => input.select());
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

  await open('colorway-builder');
  const highlight = () =>
    page.$eval('[data-colorway-builder-specimen="light"]', (node) =>
      getComputedStyle(node).getPropertyValue('--clr-highlight'),
    );
  const before = await highlight();
  await page.type('#colorway-builder-name', name);
  await page.$eval('[data-seed="support"]', (field) => field.select());
  await page.keyboard.type(seed);
  assert.notEqual(await highlight(), before);
  await page.click(builderAction('apply'));
  await page.waitForSelector(`head[data-emulsify-colorway-preview="${name}"]`);
  const css = await downloadCss(page);
  await checkRoles(page, css);

  // Skin Settings shows its draft, so check both saved previews in the Builder.
  await page.reload();
  await page.waitForSelector('.js-colorway-builder[data-ready]');
  assert.equal(
    await page.$eval('[data-seed="support"]', (field) => field.value),
    seed,
  );
  await checkRoles(page, css);
  if (skin !== 'none') {
    const { token, value } = settings;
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
    `Verified essentials-only editor previews and CSS exports for ${skin}.`,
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
