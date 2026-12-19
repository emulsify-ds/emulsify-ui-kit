/**
 * @file Tests the contrast of the generated colorways and texture colors.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import tokens from '../../src/base/tokens/tokens.json' with { type: 'json' };
import { contrastRatio } from '../../src/util/token-story.js';

const textRoles = ['body', 'heading', 'link', 'link-hover', 'secondary'];
const layers = ['layer-1', 'layer-2'];
const raisedSurfaces = [...layers, 'field-1', 'field-2'];
const palettes = Object.values(tokens.colorways).flatMap(
  ({ label, light, dark }) => [
    [label, 'light', light],
    [label, 'dark', dark],
  ],
);

function blendTexture(background, texture) {
  // The texture token is a translucent sRGB color with percentage channels.
  const match = /^rgb\(([\d.]+)% ([\d.]+)% ([\d.]+)% \/ ([\d.]+)\)$/u.exec(
    texture,
  );
  assert.ok(match, `Expected a translucent sRGB texture, received ${texture}.`);
  const channels = match.slice(1).map(Number);
  const alpha = channels.pop();
  assert.ok(
    alpha > 0 && alpha < 1,
    `Expected partial opacity, received ${alpha}.`,
  );
  const backdrop = background.slice(1).match(/../g);
  return `#${backdrop
    .map((channel, index) =>
      Math.round(
        Number.parseInt(channel, 16) * (1 - alpha) +
          (channels[index] / 100) * 255 * alpha,
      )
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

test('keeps the existing colors keys as aliases for Cast Iron', () => {
  expect(tokens.colors).toEqual({
    light: tokens.colorways['cast-iron'].light,
    dark: tokens.colorways['cast-iron'].dark,
  });
});

test.each(['light', 'dark'])(
  'gives every colorway a distinct %s background',
  (variation) => {
    const backgrounds = Object.values(tokens.colorways).map((colorway) =>
      colorway[variation].background.toLowerCase(),
    );
    expect(backgrounds).toEqual([...new Set(backgrounds)]);
  },
);

test('emits a complete role set only at named Container selections', () => {
  const css = readFileSync(
    new URL('../../src/base/tokens/_colorway-properties.scss', import.meta.url),
    'utf8',
  );
  expect(css).not.toMatch(
    /:root[^{}]*\{[^}]*--clr-|\[data-component-colorway=/u,
  );
  const blocks = [
    ...css.matchAll(
      /\[data-component-colorway~='([a-z0-9-]+)'\]\[data-component-colorway~='(light|dark)'\]\s*\{([^}]+)\}/gu,
    ),
  ];
  expect(blocks).toHaveLength(Object.keys(tokens.colorways).length * 2);
  for (const [, name, variation, declarations] of blocks) {
    const inverse = variation === 'light' ? 'dark' : 'light';
    expect(declarations).toContain(`--clr-scheme: ${variation};`);
    expect(declarations).toContain(`--clr-inverse-scheme: ${inverse};`);
    for (const role of Object.keys(
      tokens.colorwayRoleValues[name][variation],
    )) {
      expect(declarations).toContain(`--clr-${role}:`);
      expect(declarations).toContain(`--clr-inverse-${role}:`);
    }
  }
});

test.each(palettes)(
  '%s %s provides readable text on the emergency surface',
  (_colorway, _variation, palette) => {
    const ratio = contrastRatio(palette['on-error'], palette.error);
    assert.ok(
      ratio >= 4.5,
      `Text on error has ${ratio.toFixed(3)}:1 contrast.`,
    );
  },
);

test.each(palettes)(
  '%s %s preserves contrast on the plain and textured background',
  (_colorway, _variation, palette) => {
    const { background, texture, link, focus } = palette;
    const textured = blendTexture(background, texture);
    const checks = [
      ...textRoles.flatMap((role) => [
        [role, palette[role], background, 4.5],
        [`${role} on texture`, palette[role], textured, 4.5],
      ]),
      ['button label', background, link, 4.5],
      ['focus indicator', focus, background, 3],
    ];

    for (const [name, foreground, backdrop, minimum] of checks) {
      const ratio = contrastRatio(foreground, backdrop);
      assert.ok(
        ratio >= minimum,
        `${name} has ${ratio.toFixed(3)}:1 contrast, below ${minimum}:1.`,
      );
    }
  },
);

test.each(palettes)(
  '%s %s preserves text, focus, and boundary contrast on layers and fields',
  (_colorway, _variation, palette) => {
    const checks = [
      ...raisedSurfaces.flatMap((surface) => [
        ...textRoles.map((role) => [role, surface, 4.5]),
        ['focus', surface, 3],
        ['border', surface, 3],
      ]),
      ['border', 'background', 3],
    ];

    for (const [role, surface, minimum] of checks) {
      const ratio = contrastRatio(palette[role], palette[surface]);
      assert.ok(
        ratio >= minimum,
        `${role} on ${surface} has ${ratio.toFixed(3)}:1 contrast, below ${minimum}:1.`,
      );
    }
  },
);

test.each(palettes)(
  '%s %s preserves contrast on textured layers',
  (_colorway, _variation, palette) => {
    for (const layer of layers) {
      const surface = blendTexture(palette[layer], palette.texture);
      const checks = [
        ...textRoles.map((role) => [role, 4.5]),
        ['focus', 3],
        ['border', 3],
      ];

      for (const [role, minimum] of checks) {
        const ratio = contrastRatio(palette[role], surface);
        assert.ok(
          ratio >= minimum,
          `${role} on textured ${layer} has ${ratio.toFixed(3)}:1 contrast, below ${minimum}:1.`,
        );
      }
    }
  },
);
