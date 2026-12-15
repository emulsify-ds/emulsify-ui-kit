/**
 * @file Checks that the preview layer controls can be switched independently.
 */

import tokens from '../base/tokens/tokens.json' with { type: 'json' };
import {
  applySkinSettings,
  clearSkinSettings,
  writeSkinSettingsFile,
  writeSkinSettingsDraft,
} from './skin-settings-file.js';
import { createStorybookTheming } from './storybook-theming.js';

test('enables the Air lens only when the toolbar requests it', () => {
  const lens =
    '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><filter id="emulsify-lens"/><filter id="emulsify-lens-large"/></svg>';
  const { globalTypes, initialGlobals, decorators } = createStorybookTheming({
    lens,
    skins: { activeSkin: 'classic', skins: [{ name: 'classic' }] },
  });
  const render = (mode) =>
    decorators[0](() => 'preview', {
      globals: { ...initialGlobals, lens: mode },
    });
  const definitions = () =>
    document.body.querySelector('svg[data-emulsify-lens]');
  const stylesheet = () =>
    document.head.querySelector('style[data-emulsify-lens]');

  try {
    expect(initialGlobals.lens).toBe('off');
    expect(globalTypes.lens.toolbar.items).toEqual([
      { value: 'off', title: 'Off' },
      { value: 'on', title: 'On' },
    ]);
    render('off');
    expect(definitions()).toBeNull();
    expect(stylesheet()).toBeNull();

    render('on');
    const svg = definitions();
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.getAttribute('focusable')).toBe('false');
    expect(svg.querySelectorAll('filter')).toHaveLength(2);
    expect(stylesheet().textContent).toContain(
      '--glass-lens-large: url(#emulsify-lens-large)',
    );
    render('on');
    expect(definitions()).toBe(svg);
  } finally {
    render('off');
  }
  expect(definitions()).toBeNull();
  expect(stylesheet()).toBeNull();
});

test('hides, observes, and restores theme and skin layers in their original order', async () => {
  const source = `
    @media all {
      @layer emulsify.tokens { :root { --clr-body: CanvasText; } }
      @layer emulsify.colorways { :root { --clr-body: black; } }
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
    loaders: [preload],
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
  const themes = 'emulsify.colorways';
  const skin = 'emulsify.base.skin';
  /** Returns the fixture story. @returns {string} Story markup. */
  const story = () => 'preview';
  /** Reads the nested layer blocks. @param {HTMLStyleElement} sheet - Test stylesheet. @returns {string[]} Ordered names. */
  const layers = (sheet) =>
    [...sheet.sheet.cssRules[0].cssRules].map((rule) => rule.name);
  /** Sets the two toolbar globals. @param {string} colorway - Container choice. @param {string} skinMode - Skin setting. */
  const select = (colorway, skinMode) =>
    decorate(story, { globals: { colorway, skin: skinMode } });

  try {
    expect(initialGlobals.skin).toBe('classic');
    expect(globalTypes.skin.toolbar.items).toEqual([
      { value: 'classic', title: 'Classic' },
      { value: 'demo', title: 'Demo' },
      { value: 'none', title: 'Structure only' },
    ]);
    expect(globalTypes).not.toHaveProperty('brand');
    expect(initialGlobals).toMatchObject({
      colorway: tokens.defaultColorway,
      colorwayVariation: 'light',
    });
    expect(
      globalTypes.colorway.toolbar.items.map(({ value }) => value),
    ).toEqual(Object.keys(tokens.colorways));
    expect(
      globalTypes.colorwayVariation.toolbar.items.map(({ value }) => value),
    ).toEqual(['light', 'dark']);
    select('system', 'classic');
    expect(document.head.hasAttribute('data-emulsify-system')).toBe(true);
    expect(layers(initial)).toEqual([foundation, skin]);

    document.head.append(late);
    await Promise.resolve();
    expect(layers(late)).toEqual([foundation, skin]);

    select('system', 'none');
    expect(layers(initial)).toEqual([foundation]);
    select('cast-iron', 'none');
    expect(document.head.hasAttribute('data-emulsify-system')).toBe(false);
    expect(layers(initial)).toEqual([foundation, themes]);
    select('cast-iron', 'demo');
    expect(document.head.hasAttribute('data-emulsify-skin')).toBe(false);
    expect(layers(initial)).toEqual([foundation, themes]);
    select('cast-iron', 'none');
    select('cast-iron', 'demo');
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
    select('system', 'demo');
    expect(layers(initial)).toEqual([foundation]);
    expect(alternate.sheet.cssRules[0].name).toBe(skin);

    select('cast-iron', 'classic');
    expect(alternate.isConnected).toBe(false);
    expect(layers(initial)).toEqual([foundation, themes, skin]);
    expect(layers(late)).toEqual([foundation, themes, skin]);

    decorate(story, {
      id: 'guides-skin-settings--skin-settings',
      globals: { skin: 'classic' },
    });
    window.dispatchEvent(
      new CustomEvent('emulsify:skin-settings-skin-change', { detail: 'none' }),
    );
    expect(layers(initial)).toEqual([foundation, themes]);
    decorate(story, {
      id: 'components-cta--cta',
      globals: { skin: 'classic' },
    });
    expect(layers(initial)).toEqual([foundation, themes, skin]);

    expect(await preload({ globals: { skin: 'classic' } })).toEqual({});
    const globals = { skin: 'demo' };
    const loading = preload({ globals });
    pending[2](alternateSkin);
    const loaded = await loading;
    decorate(
      () => {
        expect(document.head.dataset.emulsifySkin).toBe('demo');
        expect(
          document.head.querySelector('style[data-emulsify-skin="demo"]')
            .textContent,
        ).toBe(alternateSkin);
        return story();
      },
      { globals, loaded },
    );
    expect(pending).toHaveLength(3);
  } finally {
    select('cast-iron', 'classic');
    initial.remove();
    late.remove();
    delete globalThis.CSSLayerBlockRule;
    delete layer.prototype.name;
  }
});

test('only explicit page snapshots style stories, never stale globals or the editor', () => {
  const {
    globalTypes,
    initialGlobals,
    decorators: [decorate],
  } = createStorybookTheming({
    skins: {
      activeSkin: 'classic',
      skins: [{ name: 'classic', label: 'Classic' }],
    },
  });
  const select = (colorway, settings, id = 'components-cta--cta') =>
    decorate(() => 'preview', {
      id,
      globals: { colorway, settings, skin: 'classic' },
    });
  const stylesheet = () =>
    document.head.querySelector('style[data-emulsify-settings]');
  const css = (skin, radius) =>
    writeSkinSettingsFile(
      { skin, version: '2.0.0', root: { '--r-md': radius } },
      { tokens },
    );
  expect(globalTypes).not.toHaveProperty('settings');
  expect(initialGlobals).not.toHaveProperty('settings');
  const applied = css('classic', '1rem');
  const edited = css('classic', '2rem');
  try {
    select('sea-salt', 'serif');
    expect(stylesheet()).toBeNull();
    writeSkinSettingsDraft(window, applied, { tokens });
    select('blue-plate', 'custom');
    expect(stylesheet()).toBeNull();
    applySkinSettings(window, applied, { tokens });
    expect(stylesheet().textContent).toBe(applied);
    expect(document.head.lastElementChild).toBe(stylesheet());
    writeSkinSettingsDraft(window, edited, { tokens });
    select('cast-iron', 'rounded');
    expect(stylesheet().textContent).toBe(applied);
    select('sea-salt', 'none', 'guides-skin-settings--skin-settings');
    expect(stylesheet()).toBeNull();
    select('pilot-light');
    expect(stylesheet().textContent).toBe(applied);
    clearSkinSettings(window, 'classic');
    expect(stylesheet()).toBeNull();
    expect(document.head.hasAttribute('data-emulsify-settings')).toBe(false);
  } finally {
    window.localStorage.clear();
    window.sessionStorage.clear();
  }
});
