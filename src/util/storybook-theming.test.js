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
  const pending = [];
  const alternateSkin = '@layer emulsify.base.skin { body { color: red; } }';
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
    initialGlobals,
    decorators: [decorate],
  } = createStorybookTheming({
    skins: {
      activeSkin: 'classic',
      skins: [
        { name: 'classic', label: 'Classic' },
        { name: 'demo', label: 'Demo' },
      ],
      loadSkinStyles: () => new Promise((resolve) => pending.push(resolve)),
    },
  });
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
    expect(initialGlobals.skin).toBe('classic');
    expect(globalTypes.skin.toolbar.items).toEqual([
      { value: 'classic', title: 'Classic' },
      { value: 'demo', title: 'Demo' },
      { value: 'none', title: 'Structure only' },
    ]);
    expect(globalTypes.brand.toolbar.items).toContainEqual({
      value: 'none',
      title: 'No theme',
    });
    select('none', 'classic');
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
    select('emulsify', 'demo');
    expect(document.head.hasAttribute('data-emulsify-skin')).toBe(false);
    expect(layers(initial)).toEqual([foundation, themes]);
    select('emulsify', 'none');
    select('emulsify', 'demo');
    pending[0]('@layer emulsify.base.skin { body { color: blue; } }');
    await Promise.resolve();
    expect(document.head.hasAttribute('data-emulsify-skin')).toBe(false);
    expect(
      document.head.querySelector('style[data-emulsify-skin="demo"]')
        .textContent,
    ).toBe('');
    pending[1](alternateSkin);
    await Promise.resolve();
    await Promise.resolve();
    const alternate = document.head.querySelector(
      'style[data-emulsify-skin="demo"]',
    );
    expect(document.head.dataset.emulsifySkin).toBe('demo');
    expect(alternate.sheet.cssRules[0].name).toBe(skin);
    select('none', 'demo');
    expect(layers(initial)).toEqual([foundation]);
    expect(alternate.sheet.cssRules[0].name).toBe(skin);

    select('emulsify', 'classic');
    expect(alternate.isConnected).toBe(false);
    expect(layers(initial)).toEqual([foundation, themes, skin]);
    expect(layers(late)).toEqual([foundation, themes, skin]);
  } finally {
    select('emulsify', 'classic');
    initial.remove();
    late.remove();
    delete globalThis.CSSLayerBlockRule;
    delete layer.prototype.name;
  }
});
