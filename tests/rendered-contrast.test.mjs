/** @file Exercises the rendered contrast meter without a browser. */
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { contrastCases, paletteCases } from '../scripts/palette-matrix.mjs';
import { storybookGlobals } from '../scripts/storybook-globals.mjs';
import tokens from '../src/base/tokens/tokens.json' with { type: 'json' };
import { parseThemeFile } from '../src/util/theme-file.js';
import { trackPreviewImages } from '../scripts/rendered-contrast-browser.mjs';
import { createContrastMeter } from '../scripts/rendered-contrast-metrics.mjs';

const { clip, percentile, ratio, sample } = createContrastMeter();

test('settings fixtures use the editor, never a preview URL global', () => {
  for (const settings of ['none', 'serif', 'rounded']) {
    assert.equal(
      storybookGlobals({ skin: 'classic', variation: 'dark', settings }),
      'skin:classic;colorwayVariation:dark',
    );
  }
  assert.throws(() => storybookGlobals({ settings: 'custom' }), /--settings/u);
  assert.throws(
    () => storybookGlobals({ skin: 'none', settings: 'serif' }),
    /installed skin/u,
  );
});

test(
  'waits for CSS image requests while media stays open',
  { timeout: 1000 },
  async () => {
    const page = new EventEmitter();
    const background = { resourceType: () => 'image' };
    const mask = { resourceType: () => 'image' };
    const video = { resourceType: () => 'media' };
    const waitForImages = trackPreviewImages(page);
    page.evaluate = async () => {
      page.emit('request', mask);
      page.evaluate = async () => {};
    };

    page.emit('request', background);
    page.emit('request', video);
    let complete = false;
    const ready = waitForImages().then(() => {
      complete = true;
    });
    await setImmediate();
    assert.equal(complete, false);

    page.emit('requestfinished', background);
    await setImmediate();
    assert.equal(complete, false);

    page.emit('requestfailed', mask);
    await ready;
    assert.equal(complete, true);
  },
);

test('compares sRGB luminance after compositing translucent ink', () => {
  assert.equal(ratio([0, 0, 0, 1], [255, 255, 255]), 21);
  assert.equal(ratio([0, 0, 0, 0], [255, 255, 255]), 1);
  assert.ok(Math.abs(ratio([0, 0, 0, 0.5], [255, 255, 255]) - 3.9767) < 0.0001);
  assert.ok(ratio([119, 119, 119, 1], [255, 255, 255]) < 4.5);
});

test('uses the fifth percentile across an entire text run', () => {
  assert.equal(percentile([1, ...Array(19).fill(21)], 0.05), 1);
  assert.equal(percentile([1, ...Array(20).fill(21)], 0.05), 21);
  assert.equal(percentile([], 0.05), null);
});

test('clips glyph boxes to the page and samples the remaining pixels', () => {
  const page = { left: 0, top: 0, right: 2, bottom: 1 };
  const box = { left: -4, top: -1, right: 1, bottom: 2 };
  assert.deepEqual(clip(box, page), { left: 0, top: 0, right: 1, bottom: 1 });
  assert.equal(clip({ ...box, right: 0 }, page), null);
  const image = {
    width: 2,
    height: 1,
    data: [255, 255, 255, 255, 0, 0, 0, 255],
  };
  const run = { boxes: [box], ink: [0, 0, 0, 1] };
  assert.equal(sample(image, run), 21);
  assert.equal(sample(image, { ...run, boxes: [{ ...box, right: 2 }] }), 1);
});

test('considers dark borders in the prescan and confirms the painted glyphs', () => {
  const black = [0, 0, 0, 255];
  const white = [255, 255, 255, 255];
  const pixels = { width: 3, height: 1, data: [...black, ...black, ...white] };
  const run = {
    ink: [0, 0, 0, 1],
    boxes: [{ left: 0, top: 0, right: 3, bottom: 1 }],
  };
  const glyphs = {
    left: 1,
    top: 0,
    width: 2,
    black: [...black, ...black],
    white: [...black, ...white],
  };
  assert.equal(sample(pixels, run, { fraction: 0 }), 1);
  assert.equal(sample(pixels, run, { glyphs }), 21);

  glyphs.white = [...white, ...white];
  assert.equal(sample(pixels, run, { glyphs }), 1);
  glyphs.white = [...black, ...black];
  assert.equal(sample(pixels, run, { glyphs }), null);
});

test('contrast covers every selected Container mapping, both variations and System', () => {
  const stories = [
    { id: 'article', title: 'Components/Article' },
    { id: 'home', title: 'Examples/Home' },
  ];
  const colorways = ['sea-salt', 'studio'];
  const cases = contrastCases(stories, colorways, {});
  for (const skin of ['air', 'classic']) {
    for (const { id } of stories) {
      const views = cases.filter(
        (c) => c.skin === skin && c.story === id && c.settings === 'none',
      );
      assert.equal(views.length, (colorways.length * 3 + 1) * 2);
      for (const variation of ['light', 'dark']) {
        const visible = views.filter((c) => c.variation === variation);
        assert.deepEqual(
          visible.filter((c) => c.colorway === 'system').map((c) => c.palette),
          ['default'],
        );
        for (const colorway of colorways) {
          assert.deepEqual(
            visible
              .filter((c) => c.colorway === colorway)
              .map((c) => c.palette),
            ['default', 'custom', 'alternate'],
          );
        }
      }
    }
  }
  for (const settings of ['serif', 'rounded']) {
    const styled = cases.filter((c) => c.settings === settings);
    assert.equal(styled.length, (colorways.length + 1) * 2);
    assert.ok(
      styled.every(
        (c) =>
          c.story === 'home' && c.skin === 'air' && c.palette === 'default',
      ),
    );
  }
  assert.deepEqual(
    paletteCases([], {}),
    ['light', 'dark'].map((variation) => ({
      palette: 'default',
      colorway: 'system',
      variation,
    })),
  );
});

test('palette reach checks installed mappings only, and rejects ignored options', () => {
  const colorways = ['studio', 'pilot-light'];
  const reach = { reach: true };
  assert.equal(
    paletteCases(colorways, {}, reach).length,
    colorways.length * 2 * 2,
  );
  const selected = {
    colorway: 'studio',
    palette: 'alternate',
    variation: 'dark',
  };
  assert.deepEqual(paletteCases(colorways, selected, reach), [selected]);
  assert.throws(
    () => paletteCases(colorways, { colorway: 'removed' }),
    /--colorway/,
  );
  assert.throws(
    () => paletteCases(colorways, { variation: 'invalid' }),
    /--variation/,
  );
  assert.throws(
    () => paletteCases(colorways, { palette: 'default' }, reach),
    /--palette/,
  );
  assert.throws(
    () => paletteCases(colorways, { palette: 'custom', colorway: 'system' }),
    /System/,
  );
  assert.throws(() => paletteCases([], {}, reach), /installed colorway/);
});

test('test-only overlays each replace all ramp steps without touching roles', async () => {
  const ramps = tokens.reference.filter(
    ({ name, tier }) => tier === 'palette' && /-\d+$/u.test(name),
  );
  assert.ok(ramps.length);
  const distinct = new Set(ramps.map((r) => r.value));
  for (const palette of ['custom', 'alternate']) {
    const css = await readFile(
      new URL('./fixtures/palettes/' + palette + '.css', import.meta.url),
      'utf8',
    );
    const { root, themes } = parseThemeFile(css, tokens);
    assert.deepEqual(themes, {});
    assert.equal(Object.keys(root).length, ramps.length);
    for (const { name } of ramps) {
      assert.match(root[name], /^#[a-f0-9]{6}$/u);
      assert.ok(!distinct.has(root[name]), name + ' must be distinct');
      distinct.add(root[name]);
    }
  }
});
