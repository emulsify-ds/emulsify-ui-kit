/** @file Exercises the rendered contrast meter without a browser. */
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import test from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { trackPreviewImages } from '../scripts/rendered-contrast-browser.mjs';
import { createContrastMeter } from '../scripts/rendered-contrast-metrics.mjs';

const { clip, percentile, ratio, sample } = createContrastMeter();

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
