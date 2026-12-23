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

test('only the three kit appearance controls are registered, even with stale options', () => {
  const { globalTypes, initialGlobals } = createStorybookTheming({
    lens: '<svg/>',
    skins: { activeSkin: 'air', skins: [{ name: 'air', label: 'Air' }] },
  });
  const keys = ['skin', 'colorway', 'colorwayVariation'];
  expect(Object.keys(globalTypes)).toEqual(keys);
  expect(Object.keys(initialGlobals)).toEqual(keys);
  expect(keys.map((key) => globalTypes[key].name)).toEqual([
    'Skin',
    'Container Colorway',
    'Container Colorway Variation',
  ]);
});

test('hides, observes, and restores colorway and skin layers in their original order', async () => {
  const source = `
    @media all {
      @layer emulsify.tokens { :root { --clr-body: CanvasText; } }
      @layer emulsify.colorways { :root { --clr-body: black; } }
      @layer emulsify.base.skin { body { color: var(--clr-body); } }
    }
  `;
  const fonts = document.createElement('style');
  fonts.textContent = `
    @layer emulsify.base.skin {
      body { color: red; }
      @font-face { font-family: "Source Serif 4"; src: local(Serif); }
      p { color: blue; }
    }
  `;
  document.head.append(fonts);
  const fontLayer = fonts.sheet.cssRules[0];
  const fontRules = fontLayer.cssText;
  const initial = document.createElement('style');
  const late = document.createElement('style');
  const pending = [];
  const alternateSkin = '@layer emulsify.base.skin { body { color: red; } }';
  initial.textContent = source;
  late.textContent = source;
  document.head.append(initial);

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
  const colorways = 'emulsify.colorways';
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
    expect(layers(initial)).toEqual([foundation, colorways]);
    select('cast-iron', 'demo');
    expect(document.head.hasAttribute('data-emulsify-skin')).toBe(false);
    expect(layers(initial)).toEqual([foundation, colorways]);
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
    expect(layers(initial)).toEqual([foundation, colorways, skin]);
    expect(layers(late)).toEqual([foundation, colorways, skin]);

    decorate(story, {
      id: 'guides-skin-settings--skin-settings',
      globals: { skin: 'classic' },
    });
    window.dispatchEvent(
      new CustomEvent('emulsify:skin-settings-skin-change', { detail: 'none' }),
    );
    expect(layers(initial)).toEqual([foundation, colorways]);
    decorate(story, {
      id: 'components-cta--cta',
      globals: { skin: 'classic' },
    });
    expect(layers(initial)).toEqual([foundation, colorways, skin]);

    // Preload the registered face without painting the default skin.
    const serif = writeSkinSettingsFile(
      {
        skin: 'classic',
        version: '2.0.0',
        root: { '--ff-heading': '"Source Serif 4", Georgia, serif' },
      },
      { tokens },
    );
    select('cast-iron', 'none');
    applySkinSettings(window, serif, { tokens });
    expect(layers(initial)).toEqual([foundation, colorways]);
    expect(await preload({ globals: { skin: 'classic' } })).toEqual({});
    expect(layers(initial)).toEqual([foundation, colorways]);
    expect(fonts.sheet.cssRules[0]).toBe(fontLayer);
    expect(fontLayer.cssRules).toHaveLength(1);
    expect(fontLayer.cssRules[0].type).toBe(CSSRule.FONT_FACE_RULE);
    select('cast-iron', 'classic');
    expect(fontLayer.cssText).toBe(fontRules);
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
    clearSkinSettings(window, 'classic');
    select('cast-iron', 'classic');
    fonts.remove();
    initial.remove();
    late.remove();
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

test('waits for Serif only on stories using the applied heading face', async () => {
  const {
    loaders: [preload],
  } = createStorybookTheming({
    skins: { activeSkin: 'air', skins: [{ name: 'air', label: 'Air' }] },
  });
  const css = writeSkinSettingsFile(
    {
      skin: 'air',
      version: '2.0.0',
      root: { '--ff-heading': '"Source Serif 4", Georgia, serif' },
    },
    { tokens },
  );
  const story = {
    id: 'components-teaser-examples--on-backgrounds',
    globals: { skin: 'air' },
  };
  let requests = 0;
  const original = Object.getOwnPropertyDescriptor(document, 'fonts');
  const { promise, resolve } = Promise.withResolvers();
  const family = 'Source Serif 4';
  Object.defineProperty(document, 'fonts', {
    configurable: true,
    value: [
      {
        family,
        unicodeRange: 'U+460-52F',
        load: () => {
          throw new Error('Unrequested script');
        },
      },
      {
        family,
        unicodeRange: 'U+0-FF, U+131',
        load: () => {
          requests += 1;
          if (requests > 1) return Promise.reject(new Error('Missing font'));
          return promise;
        },
      },
      {
        family,
        unicodeRange: 'U+0000-00FF',
        load: () => {
          throw new Error('Obsolete face');
        },
      },
    ],
  });
  try {
    writeSkinSettingsDraft(window, css, { tokens });
    await preload(story);
    applySkinSettings(window, css, { tokens });
    await preload({ ...story, id: 'guides-skin-settings--skin-settings' });
    await preload({ ...story, globals: { skin: 'none' } });
    expect(requests).toBe(0);
    let ready = false;
    const loading = preload(story).then((result) => {
      ready = true;
      return result;
    });
    await Promise.resolve();
    await Promise.resolve();
    expect(requests).toBe(1);
    expect(ready).toBe(false);
    resolve();
    expect(await loading).toEqual({});
    expect(await preload(story)).toEqual({});
    expect(requests).toBe(2);
  } finally {
    document.head.removeAttribute('data-emulsify-skin');
    if (original) Object.defineProperty(document, 'fonts', original);
    else delete document.fonts;
    window.localStorage.clear();
    window.sessionStorage.clear();
  }
});

test('a canceled Serif preview cannot apply its late stylesheet', async () => {
  const { promise, resolve } = Promise.withResolvers();
  const {
    loaders: [preload],
  } = createStorybookTheming({
    skins: {
      activeSkin: 'air',
      skins: [
        { name: 'air', label: 'Air' },
        { name: 'classic', label: 'Classic' },
      ],
      loadSkinStyles: () => promise,
    },
  });
  const css = writeSkinSettingsFile(
    {
      skin: 'classic',
      version: '2.0.0',
      root: { '--ff-heading': '"Source Serif 4", Georgia, serif' },
    },
    { tokens },
  );
  const controller = new AbortController();
  try {
    applySkinSettings(window, css, { tokens });
    const loading = preload({
      id: 'components-typography-heading--heading',
      globals: { skin: 'classic' },
      abortSignal: controller.signal,
    });
    controller.abort();
    document.head.dataset.emulsifySkin = 'air';
    resolve('body { color: blue; }');
    await loading;
    expect(document.head.dataset.emulsifySkin).toBe('air');
    expect(document.head.querySelector('style[data-emulsify-skin]')).toBeNull();
  } finally {
    clearSkinSettings(window, 'classic');
    document.head.removeAttribute('data-emulsify-skin');
    document.head.querySelector('style[data-emulsify-skin]')?.remove();
    window.localStorage.clear();
    window.sessionStorage.clear();
  }
});

test('unlayered previews ignore unavailable URL and Skin Settings choices', async () => {
  const {
    loaders: [preload],
    decorators: [decorate],
  } = createStorybookTheming({
    unlayered: true,
    skins: {
      activeSkin: 'air',
      skins: [
        { name: 'air', label: 'Air' },
        { name: 'classic', label: 'Classic' },
      ],
    },
  });
  const story = {
    id: 'guides-skin-settings--skin-settings',
    globals: { skin: 'classic', colorway: 'system' },
  };
  try {
    expect(await preload(story)).toEqual({});
    decorate(() => 'preview', story);
    expect(document.head.dataset.emulsifySkin).toBe('air');
    expect(document.head.hasAttribute('data-emulsify-system')).toBe(true);
    window.dispatchEvent(
      new CustomEvent('emulsify:skin-settings-skin-change', { detail: 'none' }),
    );
    expect(document.head.dataset.emulsifySkin).toBe('air');
    story.globals.colorway = tokens.defaultColorway;
    decorate(() => 'preview', story);
    expect(document.head.hasAttribute('data-emulsify-system')).toBe(false);
  } finally {
    document.head.removeAttribute('data-emulsify-system');
    document.head.removeAttribute('data-emulsify-skin');
  }
});
