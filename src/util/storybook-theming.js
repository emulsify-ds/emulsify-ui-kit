/**
 * @file Shares Skin, Brand, and Settings controls across Storybook previews.
 */

import components from '../components/components.json' with { type: 'json' };
import summary from '../components/components.summary.json' with { type: 'json' };
import tokens from '../base/tokens/tokens.json' with { type: 'json' };
import {
  readSkinSettingsDraft,
  skinSettingsChange,
} from './skin-settings-file.js';
import {
  customThemeChange,
  exportBuilderCss,
  readBuilderSettings,
  readThemePreview,
} from './storybook-theme-file.js';

const removedRules = [];
const settingsStyle = 'style[data-emulsify-settings]';
const lensStyle = 'style[data-emulsify-lens]';
const lensSvg = 'svg[data-emulsify-lens]';
const settingsGuide = 'guides-skin-settings--skin-settings';
let observer;
let hideSkin = false;
let hideThemes = false;

/**
 * Removes hidden layer blocks while keeping their original rule positions.
 *
 * @param {CSSStyleSheet|CSSGroupingRule} container - Stylesheet or rule group.
 * @param {Set<CSSStyleSheet|CSSGroupingRule>} visited - Containers already read.
 */
function removeHiddenRules(container, visited) {
  if (visited.has(container)) return;
  visited.add(container);

  let rules;
  try {
    rules = container.cssRules;
  } catch (error) {
    // A stylesheet may have redirected to a cross-origin URL.
    if (error.name === 'SecurityError') return;
    throw error;
  }

  for (let index = rules.length - 1; index >= 0; index -= 1) {
    const rule = rules[index];
    if (
      rule instanceof CSSLayerBlockRule &&
      ((hideSkin && rule.name.endsWith('.skin')) ||
        (hideThemes && rule.name === 'emulsify.colorways'))
    ) {
      removedRules.push({ container, index, css: rule.cssText });
      container.deleteRule(index);
    } else if (rule instanceof CSSImportRule) {
      removeHiddenLayersFromSheet(rule.styleSheet, visited);
    } else if (rule.cssRules) {
      removeHiddenRules(rule, visited);
    }
  }
}

/**
 * Checks that a stylesheet can be read from this preview.
 *
 * @param {CSSStyleSheet|null} sheet - A document or imported stylesheet.
 * @param {Set<CSSStyleSheet|CSSGroupingRule>} visited - Containers already read.
 */
function removeHiddenLayersFromSheet(sheet, visited) {
  if (
    sheet &&
    (!sheet.href || new URL(sheet.href).origin === location.origin)
  ) {
    removeHiddenRules(sheet, visited);
  }
}

/**
 * Clears hidden layer blocks from the stylesheets loaded in the preview.
 */
function removeHiddenLayers() {
  const visited = new Set();
  const skin = document.head.querySelector('style[data-emulsify-skin]');
  for (const sheet of document.styleSheets) {
    if (sheet !== skin?.sheet) removeHiddenLayersFromSheet(sheet, visited);
  }
}

/**
 * Applies the selected layers and watches for styles that Vite adds or reloads.
 *
 * @param {boolean} nextHideSkin - Whether to hide the built skin layers.
 * @param {string} brand - The current Storybook Brand global.
 */
function setPreviewLayers(nextHideSkin, brand) {
  const nextHideThemes = brand === 'none';
  if (hideSkin === nextHideSkin && hideThemes === nextHideThemes) return;

  if (observer) {
    observer.disconnect();
    observer = undefined;
    document.head.removeEventListener('load', removeHiddenLayers, true);
    // Reverse deletion order to restore adjacent blocks at the original indices.
    for (const { container, index, css } of removedRules.reverse()) {
      container.insertRule(css, index);
    }
    removedRules.length = 0;
  }

  hideSkin = nextHideSkin;
  hideThemes = nextHideThemes;
  if (hideSkin || hideThemes) {
    removeHiddenLayers();
    observer = new MutationObserver(removeHiddenLayers);
    observer.observe(document.head, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    document.head.addEventListener('load', removeHiddenLayers, true);
  }
  document.head.toggleAttribute('data-emulsify-theme-none', hideThemes);
}

/**
 * Applies a brand after the other preview styles.
 *
 * @param {string} brand - The selected Storybook Brand global.
 * @param {string|undefined} css - The brand's unlayered theme file.
 */
function setPreviewBrand(brand, css) {
  const current = document.head.querySelector('style[data-emulsify-brand]');
  if (!css) {
    current?.remove();
    return;
  }
  if (current?.dataset.emulsifyBrand === brand && current.textContent === css) {
    return;
  }
  const style = document.createElement('style');
  style.dataset.emulsifyBrand = brand;
  style.textContent = css;
  current?.remove();
  document.head.insertBefore(style, document.head.querySelector(settingsStyle));
}

/**
 * Creates preview annotations for installed skins, brands, and their settings.
 *
 * @param {object} [options] - Storybook theme and skin settings.
 * @param {{[name: string]: string}} [options.brands] - Display names mapped to theme CSS.
 * @param {{[name: string]: string}} [options.settings] - Display names mapped to skin settings CSS.
 * @param {string} [options.lens] - Inline Air lens filters for the optional toolbar control.
 * @param {object} [options.skins] - Core's virtual skin module.
 * @param {string} [options.skins.activeSkin] - Skin baked into the preview's stylesheets.
 * @param {{name: string, label: string}[]} [options.skins.skins] - Installed skin names and labels.
 * @param {function(string): Promise<string>} [options.skins.loadSkinStyles] - Loads an alternate skin stylesheet.
 * @returns {object} Storybook global types, initial globals, and decorators.
 */
export function createStorybookTheming({
  brands = {},
  settings = {},
  lens,
  skins: { activeSkin = 'none', skins = [], loadSkinStyles } = {},
} = {}) {
  const skinItems = [];
  const skinNames = new Set(['none']);
  for (const { name, label } of skins) {
    skinItems.push({ value: name, title: label });
    skinNames.add(name);
  }
  skinItems.push({ value: 'none', title: 'Structure only' });
  const themes = new Map();
  const brandItems = [{ value: 'emulsify', title: 'Emulsify' }];
  for (const [title, css] of Object.entries(brands)) {
    const value = title.toLowerCase().trim().replace(/\s+/gu, '-');
    if (
      !/^[a-z0-9-]+$/u.test(value) ||
      value === 'emulsify' ||
      value === 'none' ||
      themes.has(value)
    ) {
      throw new Error(`Invalid or duplicate Storybook brand name: ${title}`);
    }
    themes.set(value, css);
    brandItems.push({ value, title });
  }

  const customItem = brandItems.find(
    /**
     * Finds a configured brand that uses the builder slug.
     * @param {object} item - Brand toolbar item.
     * @returns {boolean} Whether it conflicts with the builder slug.
     */
    (item) => item.value === 'custom',
  );
  if (customItem) {
    // Keep a project's existing Custom brand selectable beside the draft.
    let slug = 'custom-project';
    while (themes.has(slug)) slug += '-project';
    themes.set(slug, themes.get('custom'));
    customItem.value = slug;
    customItem.title += ' (Project)';
  }
  brandItems.push({ value: 'custom', title: 'Custom' });
  brandItems.push({ value: 'none', title: 'No theme' });

  const presets = new Map();
  const settingsItems = [{ value: 'none', title: 'None' }];
  for (const [title, css] of Object.entries(settings)) {
    const value = title.toLowerCase().trim().replace(/\s+/gu, '-');
    if (
      !/^[a-z0-9-]+$/u.test(value) ||
      value === 'none' ||
      value === 'custom' ||
      presets.has(value)
    )
      throw new Error(`Invalid or duplicate Storybook settings name: ${title}`);
    presets.set(value, css);
    settingsItems.push({ value, title });
  }
  settingsItems.push({ value: 'custom', title: 'Custom' });

  let selectedBrand;
  let selectedSkin;
  let selectedSettings;
  let toolbarSkin;
  let guideSkin;
  let storyId;

  /**
   * Loads an alternate skin before the preview paints the story.
   *
   * @param {object} context - The Storybook loader context.
   * @param {object} context.globals - Storybook preview globals.
   * @param {string} context.globals.skin - The selected skin.
   * @returns {Promise<object>} Stylesheet to apply during the first render.
   */
  async function preloadSkin({ globals: { skin } }) {
    if (!skinNames.has(skin) || skin === activeSkin || skin === 'none')
      return {};
    return { emulsifySkin: { name: skin, css: await loadSkinStyles(skin) } };
  }

  /**
   * Loads the requested alternate skin and marks it ready for browser checks.
   *
   * @param {string} skin - Selected skin name.
   * @param {string} [preloadedCss] - Styles already fetched by the loader.
   * @returns {Promise<void>} Resolves after the selection has been applied.
   */
  async function applySkin(skin, preloadedCss) {
    if (selectedSkin === skin) return;
    selectedSkin = skin;

    const head = document.head;
    head.removeAttribute('data-emulsify-skin');
    head.querySelector('style[data-emulsify-skin]')?.remove();
    if (skin === activeSkin || skin === 'none') {
      head.dataset.emulsifySkin = skin;
      return;
    }

    const style = document.createElement('style');
    style.dataset.emulsifySkin = skin;
    head.insertBefore(style, head.querySelector(settingsStyle));
    try {
      const css = preloadedCss ?? (await loadSkinStyles(skin));
      // Changing the selection removes its stylesheet, even while it loads.
      if (!style.isConnected) return;
      style.textContent = css;
      head.dataset.emulsifySkin = skin;
    } catch (error) {
      if (!style.isConnected) return;
      style.remove();
      selectedSkin = undefined;
      setPreviewLayers(activeSkin === 'none', selectedBrand);
      console.error(`Could not load the Storybook skin "${skin}".`, error);
    }
  }

  /** Uses the tab's temporary preview or the Brand toolbar selection. */
  function applyBrand() {
    if (selectedBrand === 'none') {
      setPreviewBrand(selectedBrand);
      return;
    }
    const preview = readThemePreview(window, tokens);
    if (preview) {
      setPreviewBrand(
        'theme-builder-preview',
        exportBuilderCss(preview, tokens, summary.version, { preview: true }),
      );
      return;
    }
    if (selectedBrand !== 'custom') {
      setPreviewBrand(selectedBrand, themes.get(selectedBrand));
      return;
    }
    const draft = readBuilderSettings(window, tokens);
    const fallback = draft ? undefined : themes.get('custom');
    setPreviewBrand(
      'custom',
      fallback ??
        exportBuilderCss(draft ?? {}, tokens, summary.version, {
          preview: true,
        }),
    );
  }

  /** Applies the selected unlayered settings after the brand. */
  function applySettings() {
    const { head } = document;
    const css =
      selectedSettings === 'custom'
        ? readSkinSettingsDraft(window, { tokens, components })?.css
        : presets.get(selectedSettings);
    const current = head.querySelector(settingsStyle);
    if (!css) current?.remove();
    else if (
      current?.textContent !== css ||
      current.dataset.emulsifySettings !== selectedSettings
    ) {
      const style = document.createElement('style');
      style.dataset.emulsifySettings = selectedSettings;
      style.textContent = css;
      current?.remove();
      head.append(style);
    }
    head.dataset.emulsifySettings = selectedSettings;
  }

  /**
   * Toggles the lens definitions and their local fragment references.
   * @param {string} mode - The lens toolbar selection.
   */
  function applyLens(mode) {
    const image = document.body.querySelector(lensSvg);
    if (mode !== 'on') {
      image?.remove();
      document.head.querySelector(lensStyle)?.remove();
      return;
    }
    if (image) return;

    const svg = new DOMParser().parseFromString(
      lens,
      'image/svg+xml',
    ).documentElement;
    svg.setAttribute('data-emulsify-lens', '');
    document.body.prepend(svg);

    const style = document.createElement('style');
    style.dataset.emulsifyLens = '';
    style.textContent =
      ':root { --glass-lens: url(#emulsify-lens); --glass-lens-large: url(#emulsify-lens-large); }';
    document.head.insertBefore(
      style,
      document.head.querySelector(settingsStyle),
    );
  }

  /**
   * Applies the guide's specimen skin or the selected toolbar skin.
   * @param {{name: string, css: string}} [loadedSkin] - Prefetched toolbar skin.
   */
  function applyPreviewSkin(loadedSkin) {
    const skin = guideSkin ?? toolbarSkin;
    setPreviewLayers(skin === 'none' || skin !== activeSkin, selectedBrand);
    void applySkin(
      skin,
      loadedSkin?.name === skin ? loadedSkin.css : undefined,
    );
  }

  /**
   * Changes the guide specimen skin without changing Storybook globals.
   * @param {CustomEvent} event - The skin selected by the guide.
   */
  function applyGuideSkin(event) {
    if (storyId !== settingsGuide || !skinNames.has(event.detail)) return;
    guideSkin = event.detail;
    applyPreviewSkin();
  }

  return {
    globalTypes: {
      skin: {
        name: 'Skin',
        description: 'Preview an installed skin or the component structure.',
        toolbar: {
          icon: 'paintbrush',
          dynamicTitle: true,
          items: skinItems,
        },
      },
      brand: {
        name: 'Brand',
        description:
          'Choose a brand for the preview or use the System theme without a brand.',
        toolbar: {
          icon: 'circlehollow',
          dynamicTitle: true,
          items: brandItems,
        },
      },
      settings: {
        name: 'Settings',
        description: 'Apply settings to the current skin and theme.',
        toolbar: {
          icon: 'cog',
          dynamicTitle: true,
          items: settingsItems,
        },
      },
      ...(lens && {
        lens: {
          name: 'Lens',
          description: 'Preview Air’s edge refraction in supported browsers.',
          toolbar: {
            icon: 'photo',
            dynamicTitle: true,
            items: [
              { value: 'off', title: 'Off' },
              { value: 'on', title: 'On' },
            ],
          },
        },
      }),
    },
    initialGlobals: {
      skin: activeSkin,
      brand: 'emulsify',
      settings: 'none',
      ...(lens && { lens: 'off' }),
    },
    loaders: [preloadSkin],
    decorators: [
      /**
       * Applies the selected theme before the story renders.
       *
       * @param {Function} Story - The rendered Storybook story.
       * @param {object} context - The Storybook context.
       * @param {string} context.id - The Storybook story ID.
       * @param {object} context.globals - Storybook preview globals.
       * @param {string} context.globals.brand - The selected brand.
       * @param {string} context.globals.skin - The selected skin.
       * @param {string} context.globals.settings - The selected settings.
       * @param {string} [context.globals.lens] - The selected lens mode.
       * @param {object} [context.loaded] - Values from Storybook loaders.
       * @returns {React.ReactElement} The wrapped story.
       */
      (
        Story,
        {
          id,
          globals: { brand, skin, settings: activeSettings, lens: lensMode },
          loaded,
        },
      ) => {
        if (selectedBrand === undefined) {
          window.addEventListener(customThemeChange, applyBrand);
          window.addEventListener(skinSettingsChange, applySettings);
          window.addEventListener(
            'emulsify:skin-settings-skin-change',
            applyGuideSkin,
          );
        }
        selectedBrand = brand ?? 'emulsify';
        selectedSettings =
          activeSettings === 'custom' || presets.has(activeSettings)
            ? activeSettings
            : 'none';
        const nextToolbarSkin = skinNames.has(skin) ? skin : activeSkin;
        if (storyId !== id || toolbarSkin !== nextToolbarSkin)
          guideSkin = undefined;
        toolbarSkin = nextToolbarSkin;
        storyId = id;
        applyPreviewSkin(loaded?.emulsifySkin);
        applyBrand();
        applySettings();
        if (lens) applyLens(lensMode);
        return Story();
      },
    ],
  };
}
