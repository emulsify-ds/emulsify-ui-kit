/**
 * @file Exercise the editors in an essentials-only standalone Storybook.
 * Run via stdin from the starter root to resolve Core and Puppeteer there.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  cp,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { launch } from 'puppeteer';

const core = import.meta.resolve('@emulsify/core/package.json');
const { startStorybookServer } = await import(
  new URL('./scripts/a11y.js', core)
);
const server = await startStorybookServer('.out');
const skinName = 'harbor';
const fileName = skinName + '.skin.json';
const settings = [
  { token: '--r-md', pixels: '18', value: '1.125rem' },
  { token: '--content-width', pixels: '800', value: '50rem' },
];
const skinAction = (action) => `[data-skin-builder-action="${action}"]`;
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

/** Read the actual download before the isolated browser context closes. */
async function download(page, action, filename) {
  await focusVisible(page, action);
  const downloadPath = await mkdtemp(join(tmpdir(), 'essentials-download-'));
  const cdp = await page.createCDPSession();
  const done = Promise.withResolvers();
  const timeout = setTimeout(
    () => done.reject(new Error('No download of ' + filename)),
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
    return await readFile(join(downloadPath, filename), 'utf8');
  } finally {
    clearTimeout(timeout);
    await cdp.detach();
    await rm(downloadPath, { recursive: true, force: true });
  }
}

/** Install the download without changing the starter used by later checks. */
async function buildSkin(source, parent, context) {
  const file = JSON.parse(source);
  assert.equal(file.name, skinName);
  assert.equal(file.extends, parent);
  assert.deepEqual(file.tokens, { '--r-md': '1.125rem' });
  assert.deepEqual(file.settings, { '--content-width': '50rem' });

  const cwd = await mkdtemp(join(tmpdir(), 'essentials-skin-'));
  try {
    for (const path of [
      'assets',
      'config',
      'scripts',
      'src',
      'project.emulsify.json',
      'package.json',
    ]) {
      await cp(path, join(cwd, path), { recursive: true });
    }
    await symlink(resolve('node_modules'), join(cwd, 'node_modules'));
    await writeFile(join(cwd, fileName), source);
    const run = (...args) =>
      execFileSync('npm', ['run', ...args], { cwd, stdio: 'inherit' });
    run('skin:new', '--', '--from', fileName);
    run('skin:use', '--', skinName);
    run('build');
    const css = await readFile(join(cwd, 'dist/base/base.css'), 'utf8');
    // Load layout after Base, just as a theme does. Finding a declaration
    // in Base alone misses a width that Container subsequently overrides.
    const layout = await readFile(join(cwd, 'dist/layout/layout.css'), 'utf8');
    const built = await context.newPage();
    await built.setContent(`<style>${css}</style><style>${layout}</style>`);
    for (const { token, value } of settings) {
      const actual = await built.evaluate(
        (key) =>
          getComputedStyle(document.documentElement)
            .getPropertyValue(key)
            .trim(),
        token,
      );
      assert.equal(actual, value, `Built ${parent} child’s ${token}`);
    }
    await built.close();
  } finally {
    await rm(cwd, { recursive: true, force: true });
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
  async function open(editor, selection = skin) {
    await page.goto(
      `${server.baseUrl}/iframe.html?viewMode=story&id=guides-${editor}--${editor}&globals=skin:${selection}`,
    );
    await page.waitForSelector(`head[data-emulsify-skin="${skin}"]`);
    await page.waitForSelector(`.js-${editor}[data-ready]`);
    const ids = await page.$$eval('#storybook-root [id]', (nodes) =>
      nodes.map((node) => node.id),
    );
    assert.equal(new Set(ids).size, ids.length, `Unique IDs in ${editor}`);
  }

  await open('skin-builder');
  if (skin === 'none') {
    assert.ok(await page.$('[data-skin-builder-unavailable]'));
    assert.equal(await page.$('[data-skin-builder-controls]'), null);
  } else {
    await page.type('#skin-builder-name', skinName);
    for (const { token, pixels, value } of settings) {
      const field = `[data-setting="${token}"] input[type="number"]`;
      await focusVisible(page, field);
      await page.$eval(field, (input) => input.select());
      await page.keyboard.type(pixels);
      await page.keyboard.press('Tab');
      const actual = await page.$eval(
        '[data-skin-builder-specimen]',
        (node, key) => getComputedStyle(node).getPropertyValue(key).trim(),
        token,
      );
      assert.equal(actual, value, `Preview of ${token}`);
    }
    await focusVisible(page, skinAction('apply'));
    await page.keyboard.press('Enter');
    const source = await download(page, skinAction('download'), fileName);
    await focusVisible(page, '[data-skin-builder-exports] summary');
    await page.keyboard.press('Enter');
    const css = await download(
      page,
      skinAction('download-css'),
      skinName + '.css',
    );
    for (const { token, value } of settings) {
      assert.ok(
        css.includes(`${token}: ${value};`),
        `Missing ${token} in downloaded CSS`,
      );
    }
    await buildSkin(source, skin, context);
    assert.deepEqual(errors, []);
  }

  await open('colorway-builder', skin === 'none' ? skin : skinName);
  if (skin !== 'none') {
    await page.waitForSelector(
      `head[data-emulsify-skin-preview="${skinName}"]`,
    );
  }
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
  await page.click('[data-colorway-builder-exports] summary');
  const css = await download(
    page,
    builderAction('download-css'),
    name + '.css',
  );
  await checkRoles(page, css);

  // The Skin Builder shows its draft. Test both applied previews here.
  await page.reload();
  await page.waitForSelector('.js-colorway-builder[data-ready]');
  assert.equal(
    await page.$eval('[data-seed="support"]', (field) => field.value),
    seed,
  );
  await checkRoles(page, css);
  if (skin !== 'none') {
    for (const { token, value } of settings) {
      const applied = await page.evaluate(
        (key) =>
          getComputedStyle(document.documentElement)
            .getPropertyValue(key)
            .trim(),
        token,
      );
      assert.equal(applied, value, `Applied ${token} after reload`);
    }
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
