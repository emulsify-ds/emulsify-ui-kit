/**
 * @file Check Colorway Builder edits against the browser's rendered Containers.
 */
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { launch } from 'puppeteer';
import { startPaletteServer, storybookGlobals } from './storybook-globals.mjs';
import {
  checkEditorAction,
  checkEditorFields,
  openGroup,
} from './editor-checks.mjs';
import { buildColorway } from '../tests/util/colorway-fixture.mjs';
import tokens from '../src/base/tokens/tokens.json' with { type: 'json' };
import { installedColorways } from '../src/util/storybook-colorways.js';

const { values } = parseArgs({
  options: {
    'storybook-dir': { type: 'string', default: '.out' },
    skin: { type: 'string', default: 'air' },
  },
});
const { skin } = values;
const builder = 'guides-colorway-builder--colorway-builder';
const action = (name) => `[data-colorway-builder-action="${name}"]`;
const applied = 'head style[data-emulsify-colorway-preview]';
const downloadPath = await mkdtemp(join(tmpdir(), 'colorway-builder-'));

/** Chrome can create an empty placeholder before writing the actual file. */
async function downloadLinks(page) {
  const cdp = await page.createCDPSession();
  await cdp.send('Browser.setDownloadBehavior', {
    behavior: 'allow',
    downloadPath,
    eventsEnabled: true,
  });
  return async (button, name) => {
    const done = Promise.withResolvers();
    const timeout = setTimeout(
      () => done.reject(new Error('No download: ' + name)),
      10000,
    );
    const progress = ({ state }) => {
      if (state !== 'inProgress') done.resolve(state);
    };
    cdp.on('Browser.downloadProgress', progress);
    try {
      const [state] = await Promise.all([
        done.promise,
        page.click(action(button)),
      ]);
      assert.equal(state, 'completed', name);
      return readFile(join(downloadPath, name));
    } finally {
      clearTimeout(timeout);
      cdp.off('Browser.downloadProgress', progress);
    }
  };
}

/** Compare every ordinary and inverse role with the actual build, not another
 * call to the editor's recipe. Chrome normalizes equivalent color syntaxes. */
async function checkRoles(frame, selector, expected, variation) {
  const other = variation === 'light' ? 'dark' : 'light';
  const colors = {};
  for (const [role, value] of Object.entries(expected[variation])) {
    colors['--clr-' + role] = value;
    colors['--clr-inverse-' + role] = expected[other][role];
  }
  const differences = await frame.$eval(
    selector,
    (node, wanted) => {
      const css = getComputedStyle(node);
      const issues = [];
      const ctx = new OffscreenCanvas(1, 1).getContext('2d');
      function normalize(value) {
        if (!CSS.supports('color', value)) return value;
        ctx.fillStyle = value;
        return ctx.fillStyle;
      }
      for (const [role, value] of Object.entries(wanted)) {
        const actual = css.getPropertyValue(role).trim();
        if (normalize(actual) !== normalize(value))
          issues.push({ role, actual, value });
      }
      return issues;
    },
    colors,
  );
  assert.deepEqual(differences, [], selector + ' ' + variation);
}

/** Replace the existing value using keyboard input and normal input events. */
async function enter(page, selector, text) {
  await page.$eval(selector, (field) => field.select());
  await page.keyboard.type(text);
}

const nameField = '#colorway-builder-name';
const name = 'autumn-library';
const sample = (mode) => '[data-colorway-builder-specimen="' + mode + '"]';
const modes = ['light', 'dark'];

/** Check the manager too. A direct iframe cannot prove that the addon updated
 * the roster or unlocked the two global controls on a full page. */
async function checkToolbar(page, baseUrl, expected) {
  const picker = 'button[name=colorway]';
  const variation = 'button[name=colorwayVariation]';
  const preview =
    picker + '[aria-label="Container Colorway Autumn Library (preview)"]';
  async function visit(id) {
    await page.goto(baseUrl + '/?path=/story/' + id + '&globals=skin:' + skin);
    await page.waitForSelector(picker);
    return page.waitForFrame((frame) => frame.url().includes('/iframe.html?'));
  }
  const guide = await visit(builder);
  await guide.waitForSelector('.js-colorway-builder[data-ready]');
  await guide.click(action('apply'));
  await page.waitForSelector(preview);
  await page.click(picker);
  await page.waitForSelector('#colorway-opt-' + name);
  await page.keyboard.press('Escape');
  const home = await visit('examples-home--home');
  await page.waitForSelector(preview + '[aria-disabled="false"]');
  await page.click(variation);
  await page.waitForSelector('#colorwayVariation-opt-dark');
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  const section = '.js-container[data-component-colorway]';
  await home.waitForFunction(
    (selector) =>
      getComputedStyle(document.querySelector(selector) ?? document.body)
        .getPropertyValue('--clr-scheme')
        .trim() === 'dark',
    {},
    section,
  );
  await checkRoles(home, section, expected, 'dark');
  await page.click(picker);
  await page.waitForSelector('#colorway-opt-' + name);
  await page.keyboard.press('Home');
  await page.keyboard.press('Enter');
  await page.waitForSelector(picker + '[aria-disabled="true"]');
  await page.waitForSelector(variation + '[aria-disabled="true"]');
  await home.waitForSelector(applied, { hidden: true });
  const back = await visit(builder);
  await back.waitForSelector('.js-colorway-builder[data-ready]');
  await back.click(action('clear'));
  await page.click(picker);
  await page.waitForSelector(
    '#colorway-opt-' + installedColorways.selected.value,
  );
  await page.waitForSelector('#colorway-opt-' + name, { hidden: true });
  await page.keyboard.press('Escape');
}

async function exercise(page, baseUrl) {
  const open = async (id, colorway, variation) => {
    const globals = storybookGlobals({ skin, colorway, variation });
    await page.goto(
      `${baseUrl}/iframe.html?viewMode=story&id=${id}&globals=${globals}`,
    );
    await page.waitForSelector(`head[data-emulsify-skin="${skin}"]`);
    await page.waitForSelector(
      id === builder ? '.js-colorway-builder[data-ready]' : '.js-container',
    );
  };
  await open(builder);
  await checkEditorFields(page);
  const broken = await page.$$eval(
    '.js-colorway-builder a[href^="#"]',
    (links) =>
      links
        .filter((a) => !document.getElementById(a.hash.slice(1)))
        .map((a) => a.hash),
  );
  assert.deepEqual(broken, []);
  const ratios = () =>
    page.$$eval('[data-colorway-builder-result]', (cells) =>
      cells.map((c) => c.textContent),
    );
  const initial = await ratios();
  assert.ok(initial.length && initial.every((value) => value.endsWith(':1')));
  const media = await page.createCDPSession();
  await media.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'forced-colors', value: 'active' }],
  });
  await open(builder);
  assert.deepEqual(await ratios(), initial);
  await media.send('Emulation.setEmulatedMedia', { features: [] });
  await media.detach();

  for (const invalid of [
    'Not a slug',
    'system',
    installedColorways.selected.value,
  ]) {
    await enter(page, nameField, invalid);
    assert.equal(await page.$eval(nameField, (el) => el.ariaInvalid), 'true');
    await page.click(action('apply'));
    assert.equal(await page.$(applied), null);
  }
  await enter(page, nameField, name);
  assert.match(
    await page.$eval('#colorway-builder-label', (el) => el.textContent),
    /Autumn Library/,
  );
  const seeds = {
    primary: '#005456',
    secondary: '#5a445f',
    accent: '#bf4914',
    neutral: '#413521',
    support: '#2b735e',
  };
  await enter(page, '[data-seed=primary]', 'invalid');
  assert.equal(
    await page.$eval('[data-seed=primary]', (el) => el.ariaInvalid),
    'true',
  );
  for (const [family, value] of Object.entries(seeds)) {
    await enter(page, `[data-seed="${family}"]`, value);
    assert.equal(
      await page.$eval(`[data-picker="${family}"]`, (el) => el.value),
      value,
    );
  }
  await openGroup(page, '[data-colorway-builder-tuning]');
  await page.select('#colorway-builder-role', 'heading');
  await page.select('[data-step=light]', '0');
  assert.match(
    await page.$eval('[data-tuning-note]', (el) => el.textContent),
    /adjusted/,
  );
  assert.ok((await ratios()).every((value) => value.endsWith(':1')));
  await page.select('[data-step=light]', '950');
  assert.equal(await page.$(applied), null);
  await checkEditorAction(
    page,
    action('apply'),
    '[data-colorway-builder-preview-status]',
    /Autumn Library/,
  );
  await page.waitForSelector(applied);
  const download = await downloadLinks(page);
  const tokenFile = name + '.tokens.json';
  const source = JSON.parse(await download('download-tokens', tokenFile));
  assert.deepEqual(source.$extensions['org.emulsify'].seeds, seeds);
  assert.match(
    await page.$eval(
      '[data-colorway-builder-transfer-status]',
      (el) => el.textContent,
    ),
    /Downloaded/,
  );
  await openGroup(page, '[data-colorway-builder-exports]');
  const css = (await download('download-css', name + '.css')).toString();
  const figma = await download('download-figma', 'figma-variables.zip');
  const studio = await download('download-studio', 'tokens-studio.json');
  assert.equal(figma.readUInt32LE(), 0x04034b50);
  assert.equal(JSON.parse(studio).$themes.length, 2);

  const installed = buildColorway(name, source, { theme: css });
  const expected = installed.colorways[name];
  for (const mode of modes)
    await checkRoles(page, sample(mode), expected, mode);
  for (const [slug, original] of Object.entries(tokens.colorways)) {
    assert.deepEqual(installed.colorways[slug], original);
  }
  // Continue editing without changing the applied snapshot.
  await enter(page, '[data-seed=neutral]', '#333388');
  for (const id of [
    'components-typography-heading--heading',
    'components-cta--cta',
    'examples-home--home',
  ]) {
    for (const mode of modes) {
      await open(id, undefined, mode);
      await page.waitForSelector(applied);
      const selector = '.js-container[data-component-colorway]';
      await checkRoles(page, selector, expected, mode);
      if (id === 'examples-home--home') {
        await checkRoles(page, '[data-component-gradient]', expected, 'dark');
      }
    }
  }
  const heading = 'components-typography-heading--heading';
  for (const [slug, original] of Object.entries(tokens.colorways)) {
    for (const mode of modes) {
      await open(heading, slug, mode);
      await checkRoles(page, '.heading', original, mode);
      assert.equal(await page.$(applied), null);
    }
  }
  await open(builder);
  assert.equal(
    await page.$eval('[data-seed=neutral]', (el) => el.value),
    '#333388',
  );
  await checkEditorAction(
    page,
    action('clear'),
    '[data-colorway-builder-preview-status]',
    /removed/,
  );
  assert.equal(await page.$(applied), null);
  page.once('dialog', (dialog) => dialog.accept());
  await page.click(action('reset'));
  assert.equal(await page.$eval(nameField, (el) => el.value), '');
  for (const filename of [tokenFile, name + '.css']) {
    await (
      await page.$('[data-colorway-builder-file]')
    ).uploadFile(join(downloadPath, filename));
    await page.waitForFunction(
      (file) =>
        document
          .querySelector('[data-colorway-builder-draft-status]')
          .textContent.includes('Opened ' + file),
      {},
      filename,
    );
    for (const mode of modes)
      await checkRoles(page, sample(mode), expected, mode);
  }
  await open(heading);
  assert.equal(await page.$(applied), null);
  const current = installedColorways.selected.value;
  if (current !== 'system')
    await checkRoles(page, '.heading', tokens.colorways[current], 'light');
  await checkToolbar(page, baseUrl, expected);
}

const server = await startPaletteServer(values['storybook-dir']);
let browser;
try {
  browser = await launch({
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await exercise(page, server.baseUrl);
  assert.deepEqual(errors, []);
  console.log(`Colorway Builder checks passed with skin ${skin}.`);
} finally {
  await browser?.close();
  await server.close();
  await rm(downloadPath, { recursive: true, force: true });
}
