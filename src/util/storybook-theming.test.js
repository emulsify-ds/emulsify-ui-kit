/**
 * @file Checks that the two preview layer controls can be switched independently.
 */

import { createStorybookTheming } from './storybook-theming.js';

test('hides, observes, and restores theme and skin layers in their original order', async () => {
  const source = `
    @media all {
      @layer emulsify.tokens { :root { --clr-body: CanvasText; } }
      @layer emulsify.themes { :root { --clr-body: black; } }
      @layer emulsify.base.skin { body { color: var(--clr-body); } }
    }
  `;
  const initial = document.createElement('style');
  const late = document.createElement('style');
  initial.textContent = source;
  late.textContent = source;
  document.head.append(initial);

  // jsdom parses layer blocks but does not expose the browser's name API.
  const layer = initial.sheet.cssRules[0].cssRules[0].constructor;
  Object.defineProperty(globalThis, 'CSSLayerBlockRule', {
    configurable: true,
    value: layer,
  });
  Object.defineProperty(layer.prototype, 'name', {
    configurable: true,
    /** Returns jsdom's layer name. @returns {string} Layer name. */
    get() {
      return this.layerName;
    },
  });

  const {
    globalTypes,
    decorators: [decorate],
  } = createStorybookTheming();
  const foundation = 'emulsify.tokens';
  const themes = 'emulsify.themes';
  const skin = 'emulsify.base.skin';
  /** Returns the fixture story. @returns {string} Story markup. */
  const story = () => 'preview';
  /** Reads the nested layer blocks. @param {HTMLStyleElement} sheet - Test stylesheet. @returns {string[]} Ordered names. */
  const layers = (sheet) =>
    [...sheet.sheet.cssRules[0].cssRules].map((rule) => rule.name);
  /** Sets the two toolbar globals. @param {string} brand - Brand setting. @param {string} skinMode - Skin setting. */
  const select = (brand, skinMode) =>
    decorate(story, { globals: { brand, skin: skinMode } });

  try {
    expect(globalTypes.brand.toolbar.items).toContainEqual({
      value: 'none',
      title: 'No theme',
    });
    select('none', 'emulsify');
    expect(document.head.hasAttribute('data-emulsify-theme-none')).toBe(true);
    expect(layers(initial)).toEqual([foundation, skin]);

    document.head.append(late);
    await Promise.resolve();
    expect(layers(late)).toEqual([foundation, skin]);

    select('none', 'none');
    expect(layers(initial)).toEqual([foundation]);
    select('emulsify', 'none');
    expect(document.head.hasAttribute('data-emulsify-theme-none')).toBe(false);
    expect(layers(initial)).toEqual([foundation, themes]);
    select('emulsify', 'emulsify');
    expect(layers(initial)).toEqual([foundation, themes, skin]);
    expect(layers(late)).toEqual([foundation, themes, skin]);
  } finally {
    select('emulsify', 'emulsify');
    initial.remove();
    late.remove();
    delete globalThis.CSSLayerBlockRule;
    delete layer.prototype.name;
  }
});
