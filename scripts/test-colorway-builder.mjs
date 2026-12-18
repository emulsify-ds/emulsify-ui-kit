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
import { installedColorways } from '../src/util/storybook-colorways.js';

const { values } = parseArgs({
  options: {
    'storybook-dir': { type: 'string', default: '.out' },
    skin: { type: 'string', default: 'air' },
  },
});
const { skin } = values;
const builder = 'guides-colorway-builder--colorway-builder';
const edit = (name) => `[data-colorway-builder-edit-${name}]`;
const action = (name) => `[data-colorway-builder-action="${name}"]`;
const applied = 'head style[data-emulsify-colorway-preview]';
const downloadPath = await mkdtemp(join(tmpdir(), 'colorway-builder-'));

/** Inspect both the inherited tokens and the text the skin painted. */
function inspectHeading(heading) {
  const scope = heading.closest('.js-container');
  if (scope.parentElement.closest('.js-container'))
    throw new Error('Duplicate preview Container');
  const css = getComputedStyle(heading);
  // Normalize equivalent Sass and inline colors, including texture alpha.
  const ctx = new OffscreenCanvas(1, 1).getContext('2d');
  function normalized(value) {
    if (!CSS.supports('color', value)) return value;
    ctx.fillStyle = value;
    return ctx.fillStyle;
  }
  const tokens = {};
  for (const key of css) {
    if (/^--(?:clr|pal)-/u.test(key))
      tokens[key] = normalized(css.getPropertyValue(key).trim());
  }
  if (
    document.head.dataset.emulsifySkin !== 'none' &&
    normalized(css.color) !== tokens['--clr-heading']
  )
    throw new Error('Heading did not paint its role');
  return { selection: scope.dataset.componentColorway, tokens };
}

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

async function exercise(page, baseUrl) {
  const { selected, items } = installedColorways;
  const names = items.map(({ value }) => value);
  const open = async (id, colorway, variation) => {
    const globals = storybookGlobals({ skin, colorway, variation });
    await page.goto(
      `${baseUrl}/iframe.html?viewMode=story&id=${id}&globals=${globals}`,
    );
    await page.waitForSelector(`head[data-emulsify-skin="${skin}"]`);
    await page.waitForSelector(
      id === builder
        ? '.js-colorway-builder[data-ready]'
        : '#storybook-root .heading',
    );
  };
  await open(builder);
  if (selected.value === 'system') {
    assert.match(
      await page.$eval('.js-colorway-builder', (node) => node.textContent),
      /colorway:new/u,
    );
    return;
  }
  await checkEditorFields(page);
  // Forced colors must not replace the draft colors used to compute ratios.
  const ratios = () =>
    page.$$eval('[data-colorway-builder-result]', (cells) =>
      cells.map((cell) => cell.textContent),
    );
  const installedRatios = await ratios();
  assert.ok(installedRatios.length);
  const media = await page.createCDPSession();
  await media.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'forced-colors', value: 'active' }],
  });
  await open(builder);
  assert.deepEqual(await ratios(), installedRatios);
  await media.send('Emulation.setEmulatedMedia', { features: [] });
  await media.detach();
  await open(builder);
  const colorway = '#colorway-builder-colorway';
  const variation = '#colorway-builder-variation';
  const palette = edit('palette');
  const subject =
    names.find((name) => name !== selected.value) ?? selected.value;
  const specimen = '[data-colorway-builder-specimen] h3';
  const links = await page.$$eval(
    '.js-colorway-builder a[href^="#"]',
    (nodes) =>
      nodes
        .filter((link) => !document.getElementById(link.hash.slice(1)))
        .map((link) => link.hash),
  );
  assert.deepEqual(links, [], 'Specimen links have targets');
  for (const picker of [colorway, edit('colorway')]) {
    assert.deepEqual(
      await page.$$eval(picker + ' option', (opts) => opts.map((o) => o.value)),
      names,
    );
    assert.equal(
      await page.$eval(picker, (node) => node.value),
      selected.value,
    );
  }

  async function mapHeading(value) {
    await page.select(edit('colorway'), subject);
    await page.select(edit('variation'), 'light');
    await page.select(edit('role'), 'heading');
    await page.select(palette, value);
    assert.equal(await page.$eval(colorway, (node) => node.value), subject);
    assert.equal(await page.$eval(variation, (node) => node.value), 'light');
  }

  /** Compare the same real Heading in each installed scope, including inverse roles. */
  async function capture(inBuilder, css) {
    const result = {};
    for (const name of names) {
      for (const mode of ['light', 'dark']) {
        if (inBuilder) {
          await page.select(colorway, name);
          await page.select(variation, mode);
        } else {
          await open('components-typography-heading--heading', name, mode);
          if (css) await page.addStyleTag({ content: css });
        }
        const { selection, tokens } = await page.$eval(
          inBuilder ? specimen : '#storybook-root .heading',
          inspectHeading,
        );
        assert.equal(selection, `${name} ${mode}`);
        result[selection] = tokens;
      }
    }
    return result;
  }
  const original = await capture(true);
  const changed = structuredClone(original);
  const light = changed[subject + ' light'];
  const step =
    light['--clr-heading'] === light['--pal-support-900']
      ? '--pal-brand-900'
      : '--pal-support-900';
  assert.ok(light[step]);
  assert.notEqual(light[step], light['--clr-heading']);
  light['--clr-heading'] = light[step];
  changed[subject + ' dark']['--clr-inverse-heading'] = light[step];
  await page.$eval('#colorway-builder-name', (node) => node.select());
  await page.keyboard.type('Autumn Library');
  await openGroup(page, '[data-colorway-builder-mappings]');
  await mapHeading(step);
  assert.deepEqual(await capture(true), changed, 'Specimen isolates the edit');
  assert.equal(
    await page.$(applied),
    null,
    'Editing alone does not apply a draft',
  );

  await openGroup(page, '[data-colorway-builder-design-exports]');
  const download = await downloadLinks(page);
  const css = (await download('download-css', 'autumn-library.css')).toString();
  const overlay = await download('download-tokens', 'brand.tokens.json');
  const figma = await download('design-figma', 'figma-variables.zip');
  const studio = await download('design-studio', 'tokens-studio.json');
  const mapping = JSON.parse(overlay).colorways;
  assert.deepEqual(Object.keys(mapping), [subject]);
  assert.equal(
    mapping[subject].light.heading.$value,
    '{palette.' + step.slice(6).replace('-', '.') + '}',
  );
  assert.equal(figma.readUInt32LE(), 0x04034b50);
  assert.equal(JSON.parse(studio).$themes.length, names.length * 2);

  await page.focus(action('apply'));
  await page.keyboard.press('Enter');
  await page.waitForSelector(applied);
  assert.deepEqual(await capture(false), changed, 'Applied story preview');
  await open(builder);
  await page.click(action('clear'));
  assert.equal(await page.$(applied), null);
  assert.deepEqual(
    await capture(true),
    changed,
    'Clearing preserves the draft',
  );
  assert.deepEqual(
    await capture(false),
    original,
    'Clearing restores installed colors',
  );
  assert.deepEqual(await capture(false, css), changed, 'Downloaded CSS alone');

  await open(builder);
  await mapHeading('');
  assert.deepEqual(await capture(true), original, 'Restore source mapping');
  const file = await page.$('[data-colorway-builder-file]');
  await file.uploadFile(join(downloadPath, 'brand.tokens.json'));
  await page.waitForFunction(
    (selector) =>
      document.querySelector(selector).textContent.includes('Imported'),
    {},
    '[data-colorway-builder-transfer-status]',
  );
  assert.deepEqual(await capture(true), changed, 'Overlay file import');

  // Reset the edited role before testing a paste of the downloaded CSS.
  await mapHeading('');
  assert.deepEqual(await capture(true), original);
  await openGroup(page, '[data-colorway-builder-import]');
  await page.$eval(
    '[data-colorway-builder-paste]',
    (field, text) => {
      field.value = text;
    },
    css,
  );
  await checkEditorAction(
    page,
    action('import'),
    '[data-colorway-builder-transfer-status]',
    /Imported Autumn Library/u,
  );
  assert.deepEqual(await capture(true), changed, 'Pasted CSS import');

  // A new name stays in the editor until the project rebuilds its token files.
  await openGroup(page, '[data-colorway-builder-mappings]');
  const roster = async (operation, name) => {
    if (name) await page.type('[data-colorway-builder-section-name]', name);
    const button = `[data-colorway-action="${operation}"]`;
    if (operation === 'create') {
      await checkEditorAction(
        page,
        button,
        '[data-colorway-builder-section-status]',
        /Created Builder New/u,
      );
      const totals = await page.evaluate(() => {
        const columns = document.querySelector(
          '[data-colorway-builder-matrix-header]',
        ).cells.length;
        const rows = document.querySelectorAll(
          '[data-colorway-builder-matrix-row]',
        );
        return [
          columns,
          [...rows].every((row) => row.cells.length === columns),
        ];
      });
      assert.deepEqual(totals, [(names.length + 1) * 2 + 1, true]);
    } else await page.click(button);
    if (name)
      assert.equal(await page.$eval(colorway, (node) => node.value), name);
  };
  await page.select(colorway, subject);
  await page.select(variation, 'light');
  await roster('copy', 'builder-copy');
  await roster('rename', 'builder-draft');
  const copy = await page.$eval(specimen, inspectHeading);
  assert.deepEqual(copy.tokens, light, 'A copy retains remapped roles');
  assert.equal(
    await page.$eval(action('download-css'), (node) => node.disabled),
    true,
  );
  await page.click(action('apply'));
  const snapshot = await page.$eval(applied, (node) => node.textContent);
  assert.doesNotMatch(snapshot, /builder-(copy|draft)/u);
  await roster('remove');
  assert.equal(await page.$(colorway + ' option[value="builder-draft"]'), null);
  await roster('create', 'builder-new');
  const created = await page.$eval(specimen, inspectHeading);
  assert.deepEqual(created.tokens, original[selected.value + ' light']);

  // Palette edits reach all scopes, but never mutate an applied snapshot.
  const field = `[data-token="${step}"]`;
  await page.$eval(field, (node) => {
    node.closest('details').open = true;
  });
  const swatch = `[data-swatch-value="${step}"]`;
  const initial = await page.$eval(swatch, (node) => node.textContent);
  await page.type(field, '#223344');
  assert.equal(await page.$eval(swatch, (node) => node.textContent), '#223344');
  for (const tokens of Object.values(await capture(true))) {
    assert.equal(tokens[step], '#223344');
  }
  await roster('reset');
  assert.equal(await page.$eval(swatch, (node) => node.textContent), initial);
  assert.deepEqual(await capture(true), original);
  assert.equal(await page.$eval(applied, (node) => node.textContent), snapshot);
  assert.deepEqual(
    await capture(false),
    changed,
    'Only installed names receive preview styles',
  );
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
