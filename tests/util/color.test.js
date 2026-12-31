/**
 * @file Checks Colorway Builder color conversion, mapping, and ramps.
 */

import {
  buildRamp,
  contrastRatio,
  gamutMap,
  oklabToOklch,
  oklabToSrgb,
  oklchToOklab,
  parseColor,
  srgbToOklab,
  toHex,
} from '../../src/util/color.js';

// Published direct linear-sRGB to OKLab conversion test vectors.
// https://colorjs.io/tests/conversions.html
test.each([
  ['#ff0000', [0.627955, 0.224863, 0.125846]],
  ['#00ff00', [0.86644, -0.233888, 0.179498]],
  ['#0000ff', [0.452014, -0.032457, -0.311528]],
  ['#ffffff', [1, 0, 0]],
])('matches the published OKLab coordinates for %s', (hex, expected) => {
  const lab = srgbToOklab(parseColor(hex));
  for (const [index, channel] of expected.entries()) {
    expect(lab[index]).toBeCloseTo(channel, 6);
    expect(oklchToOklab(oklabToOklch(lab))[index]).toBeCloseTo(lab[index], 6);
  }
  expect(toHex(oklabToSrgb(expected))).toBe(hex);
});

test.each([
  ['#0F0', '#00ff00'],
  ['#00fF', '#0000ff'],
  ['rgb(100%, 0%, 0%)', '#ff0000'],
  ['rgb(0 255 0 / 100%)', '#00ff00'],
  ['rgba(0, 0, 255, 1)', '#0000ff'],
  ['hsl(-120 100% 50%)', '#0000ff'],
  ['hsl(200grad, 100%, 50%)', '#00ffff'],
  ['hsl(0.5turn 100% 50% / 1)', '#00ffff'],
  ['oklch(62.7955% .257683 29.23388)', '#ff0000'],
  ['oklab(0.452014 -0.032457 -0.311528)', '#0000ff'],
  ['color(srgb 0.3 0.4 0.5)', '#4d6680'],
])('parses %s as opaque sRGB', (input, expected) => {
  expect(toHex(parseColor(input))).toBe(expected);
});

test.each([
  '#f009',
  'rgba(0, 0, 255, .4)',
  'hsl(180 100% 50% / 80%)',
  'rgb(1, 2%, 3)',
  'rgb(10 0 .)',
  'rgb(1 2 3 / 1 / 1)',
  'rgb(srgb 0 0 0)',
  'oklch(.6 .2 .4%)',
  'var(--my-color)',
])('rejects unsupported or nonopaque color %s', (input) => {
  expect(() => parseColor(input)).toThrow(TypeError);
});

test('reduces out-of-gamut chroma at unchanged OKLCH lightness and hue', () => {
  const original = [0.7, 0.4, 30];
  const rgb = gamutMap(original);
  expect(rgb.every((channel) => channel >= 0 && channel <= 1)).toBe(true);
  const [lightness, chroma, hue] = oklabToOklch(srgbToOklab(rgb));
  expect(lightness).toBeCloseTo(original[0], 5);
  expect(chroma).toBeLessThan(original[1]);
  expect(hue).toBeCloseTo(original[2], 3);
  expect(rgb[0]).toBeCloseTo(1, 5);
  expect(toHex(gamutMap([1, 0.4, 30]))).toBe('#ffffff');
  expect(toHex(gamutMap([0, 0.4, 30]))).toBe('#000000');
});

test('preserves the nearest seed and scales the reference chroma curve', () => {
  const reference = { 200: '#9cbeaf', 400: '#638e79', 600: '#354a42' };
  const seed = '#668e79';
  const generated = buildRamp(seed, reference);
  expect(Object.keys(generated)).toEqual(Object.keys(reference));
  expect(generated[400]).toBe(seed);

  const unlocked = buildRamp(seed, reference, { lockSeed: false });
  expect(unlocked[400]).not.toBe(seed);
  expect(unlocked[200]).toBe(generated[200]);

  const coordinates = (hex) => oklabToOklch(srgbToOklab(parseColor(hex)));
  const [, seedChroma, seedHue] = coordinates(seed);
  const [, anchorChroma] = coordinates(reference[400]);
  for (const [step, hex] of Object.entries(reference)) {
    const [referenceLightness, referenceChroma] = coordinates(hex);
    const [lightness, chroma, hue] = coordinates(unlocked[step]);
    expect(lightness).toBeCloseTo(referenceLightness, 2);
    expect(chroma).toBeCloseTo(
      (seedChroma * referenceChroma) / anchorChroma,
      2,
    );
    expect(Math.abs(hue - seedHue)).toBeLessThan(4);
  }
});

test('keeps an achromatic seed neutral throughout the ramp', () => {
  const ramp = buildRamp('#888', {
    200: '#e0afaf',
    500: '#9d5b58',
    800: '#51121b',
  });
  for (const hex of Object.values(ramp)) expect(hex).toMatch(/^#(..)\1\1$/u);
});

// WCAG 2.2 relative luminance pairs use normalized linear sRGB primaries.
// https://www.w3.org/TR/WCAG22/#dfn-relative-luminance
test('computes WCAG contrast at full channel precision', () => {
  expect(contrastRatio('#000', '#fff')).toBe(21);
  expect(contrastRatio('rgb(255 0 0)', [0, 0, 0])).toBeCloseTo(5.252, 12);
  expect(contrastRatio('#777', '#fff')).toBeLessThan(4.5);
});
