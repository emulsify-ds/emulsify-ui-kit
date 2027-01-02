/**
 * @file Checks that the preview layer controls can be switched independently.
 */

import tokens from '../../src/base/tokens/tokens.json' with { type: 'json' };
import {
  applySkinPreview,
  clearSkinPreview,
  readSkinPreview,
  initialSkin,
  selectSkin,
  rememberSkinSelection,
} from '../../src/util/storybook-skin-preview.js';
import { createStorybookTheming } from '../../src/util/storybook-theming.js';

const preview = {
  name: 'harbor',
  label: 'Harbor',
  extends: 'classic',
  version: '2.0.0',
  tokens: { '--ff-heading': '"Source Serif 4", Georgia, serif' },
  settings: { '--content-width': '65rem' },
};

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
      id: 'guides-skin-builder--skin-builder',
      globals: { skin: 'classic' },
    });
    selectSkin('none');
    expect(layers(initial)).toEqual([foundation, colorways]);
    decorate(story, {
      id: 'components-cta--cta',
      globals: { skin: 'classic' },
    });
    expect(layers(initial)).toEqual([foundation, colorways, skin]);

    // Preload the registered face without painting the default skin.
    applySkinPreview(preview);
    select('cast-iron', 'none');
    expect(layers(initial)).toEqual([foundation, colorways]);
    expect(await preload({ globals: { skin: preview.name } })).toEqual({});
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
    clearSkinPreview();
    select('cast-iron', 'classic');
    fonts.remove();
    initial.remove();
    late.remove();
  }
});

test('only a selected preview styles other stories and never the builder', () => {
  const skins = {
    activeSkin: 'classic',
    skins: [{ name: 'classic', label: 'Classic' }],
  };
  const {
    globalTypes,
    initialGlobals,
    decorators: [decorate],
  } = createStorybookTheming({ skins });
  const select = (skin, id = 'components-cta--cta') =>
    decorate(() => 'preview', { id, globals: { colorway: 'sea-salt', skin } });
  const stylesheet = () =>
    document.head.querySelector('style[data-emulsify-skin-preview]');
  expect(globalTypes).not.toHaveProperty('settings');
  expect(initialGlobals).not.toHaveProperty('settings');
  const draft = { ...preview, settings: { ...preview.settings } };
  try {
    select(preview.name);
    expect(stylesheet()).toBeNull();
    applySkinPreview(draft);
    expect(stylesheet().textContent).toContain('--content-width: 65rem');
    expect(document.head.lastElementChild).toBe(stylesheet());
    draft.settings['--content-width'] = '45rem';
    select(preview.name);
    expect(readSkinPreview()).toEqual(preview);
    expect(stylesheet().textContent).toContain('--content-width: 65rem');
    expect(createStorybookTheming({ skins }).initialGlobals.skin).toBe(
      preview.name,
    );
    select(preview.name, 'guides-skin-builder--skin-builder');
    expect(stylesheet()).toBeNull();
    select('classic');
    expect(stylesheet()).toBeNull();
    rememberSkinSelection('classic');
    expect(createStorybookTheming({ skins }).initialGlobals.skin).toBe(
      'classic',
    );
    select(preview.name);
    expect(stylesheet().textContent).toContain('--content-width: 65rem');
    clearSkinPreview();
    expect(stylesheet()).toBeNull();
    expect(document.head.hasAttribute('data-emulsify-skin-preview')).toBe(
      false,
    );
    expect(readSkinPreview()).toBeNull();
  } finally {
    window.sessionStorage.clear();
  }
});

test('restored files must pass the same checks as downloads and have an installed parent', () => {
  try {
    const key = 'emulsify:skin-preview:/';
    for (const file of [
      { ...preview, name: 'air' },
      { ...preview, settings: { '--content-width': 'foo; color:red;' } },
    ]) {
      expect(() => applySkinPreview(file)).toThrow();
      window.sessionStorage.setItem(
        key,
        JSON.stringify({ file, selection: file.name }),
      );
      expect(readSkinPreview()).toBeNull();
    }
    window.sessionStorage.setItem(key, 'not JSON');
    expect(readSkinPreview()).toBeNull();
    applySkinPreview(preview);
    expect(initialSkin('air', new Set(['air']))).toBe('air');
    expect(initialSkin('classic', new Set(['classic']))).toBe(preview.name);
  } finally {
    clearSkinPreview();
  }
});

test('waits for Serif only on stories using the applied heading face', async () => {
  const {
    loaders: [preload],
  } = createStorybookTheming({
    skins: { activeSkin: 'air', skins: [{ name: 'air', label: 'Air' }] },
  });
  const story = {
    id: 'components-teaser-examples--on-backgrounds',
    globals: { skin: preview.name },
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
    await preload(story);
    applySkinPreview({ ...preview, extends: 'air' });
    await preload({ ...story, id: 'guides-skin-builder--skin-builder' });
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
    clearSkinPreview();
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
  const controller = new AbortController();
  try {
    applySkinPreview(preview);
    const loading = preload({
      id: 'components-typography-heading--heading',
      globals: { skin: preview.name },
      abortSignal: controller.signal,
    });
    controller.abort();
    document.head.dataset.emulsifySkin = 'air';
    resolve('body { color: blue; }');
    await loading;
    expect(document.head.dataset.emulsifySkin).toBe('air');
    expect(document.head.querySelector('style[data-emulsify-skin]')).toBeNull();
  } finally {
    clearSkinPreview();
    document.head.removeAttribute('data-emulsify-skin');
    document.head.querySelector('style[data-emulsify-skin]')?.remove();
    window.localStorage.clear();
    window.sessionStorage.clear();
  }
});

test('unlayered previews ignore unavailable URL and Skin Builder choices', async () => {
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
    id: 'guides-skin-builder--skin-builder',
    globals: { skin: 'classic', colorway: 'system' },
  };
  try {
    expect(await preload(story)).toEqual({});
    decorate(() => 'preview', story);
    expect(document.head.dataset.emulsifySkin).toBe('air');
    expect(document.head.hasAttribute('data-emulsify-system')).toBe(true);
    selectSkin('none');
    expect(document.head.dataset.emulsifySkin).toBe('air');
    story.globals.colorway = tokens.defaultColorway;
    decorate(() => 'preview', story);
    expect(document.head.hasAttribute('data-emulsify-system')).toBe(false);
  } finally {
    document.head.removeAttribute('data-emulsify-system');
    document.head.removeAttribute('data-emulsify-skin');
  }
});
