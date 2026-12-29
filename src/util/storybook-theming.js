/**
 * @file Applies the selected skin, colorway and tab previews across Storybook.
 */

import components from '../components/components.json' with { type: 'json' };
import tokens from '../base/tokens/tokens.json' with { type: 'json' };
import {
  readAppliedSettings,
  skinSettingsChange,
} from './skin-settings-file.js';
import {
  initialColorway,
  previewChange,
  readPreview,
} from './colorway-preview.js';
import { paintPreview } from './storybook-colorway-preview.js';
import { installedColorways } from './storybook-colorways.js';

const removedRules = [];
const settingsStyle = 'style[data-emulsify-settings]';
const settingsGuide = 'guides-skin-settings--skin-settings';
let observer;
let hideSkin = false;
let hideColorways = false;

/**
 * Save a rule in place for the next toolbar switch.
 * @param {CSSStyleSheet|CSSGroupingRule} container - Sheet or layer.
 * @param {number} index - Rule position.
 */
function hideRule(container, index) {
  removedRules.push({
    container,
    index,
    css: container.cssRules[index].cssText,
  });
  container.deleteRule(index);
}

/**
 * Identify font declarations that can stay registered between previews.
 * @param {CSSRule} rule - Direct child of a skin layer.
 * @returns {boolean} Whether the rule declares a font face.
 */
function isFontFace(rule) {
  return rule.type === CSSRule.FONT_FACE_RULE;
}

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
        (hideColorways && rule.name === 'emulsify.colorways'))
    ) {
      // Keep font registrations so an applied face can load before the
      // built skin is visible again. They apply no styles on their own.
      if (
        rule.name === 'emulsify.base.skin' &&
        Array.from(rule.cssRules).some(isFontFace)
      ) {
        for (let i = rule.cssRules.length - 1; i >= 0; i -= 1) {
          if (!isFontFace(rule.cssRules[i])) hideRule(rule, i);
        }
      } else {
        hideRule(container, index);
      }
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
 * @param {boolean} nextHideColorways - Exercise System colors without the named layer.
 */
function setPreviewLayers(nextHideSkin, nextHideColorways) {
  if (hideSkin === nextHideSkin && hideColorways === nextHideColorways) return;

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
  hideColorways = nextHideColorways;
  if (hideSkin || hideColorways) {
    removeHiddenLayers();
    observer = new MutationObserver(removeHiddenLayers);
    observer.observe(document.head, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    document.head.addEventListener('load', removeHiddenLayers, true);
  }
  document.head.toggleAttribute('data-emulsify-system', hideColorways);
}

/**
 * Creates preview annotations for installed skins and colorways.
 *
 * @param {object} [options] - Installed skin configuration.
 * @param {boolean} [options.colorwayToolbar] - Use the live colorway addon instead of the static controls.
 * @param {boolean} [options.unlayered] - Only the built skin can render.
 * @param {object} [options.skins] - Core's virtual skin module.
 * @param {string} [options.skins.activeSkin] - Skin baked into the preview's stylesheets.
 * @param {{name: string, label: string}[]} [options.skins.skins] - Installed skin names and labels.
 * @param {function(string): Promise<string>} [options.skins.loadSkinStyles] - Loads an alternate skin stylesheet.
 * @returns {object} Storybook global types, initial globals, and decorators.
 */
export function createStorybookTheming({
  skins: { activeSkin = 'none', skins = [], loadSkinStyles } = {},
  unlayered = false,
  colorwayToolbar = false,
} = {}) {
  const skinItems = [];
  const skinNames = new Set();
  for (const { name, label } of [
    ...skins,
    { name: 'none', label: 'Structure only' },
  ]) {
    if (unlayered && name !== activeSkin) continue;
    skinItems.push({ value: name, title: label });
    skinNames.add(name);
  }
  let useSystem;
  let selectedSkin;
  let toolbarSkin;
  let guideSkin;
  let storyId;
  let stopPreview;
  let pageVariation;

  /**
   * Loads the selected skin or its applied Serif heading face before paint.
   *
   * @param {object} context - The Storybook loader context.
   * @param {string} context.id - The story ID.
   * @param {AbortSignal} [context.abortSignal] - Aborted when the preview is discarded.
   * @param {object} context.globals - Storybook preview globals.
   * @param {string} context.globals.skin - The selected skin.
   * @returns {Promise<object>} Stylesheet to apply during the first render.
   */
  async function preloadSkin({ id, abortSignal, globals }) {
    const skin = unlayered ? activeSkin : (globals.skin ?? activeSkin);
    if (!skinNames.has(skin) || skin === 'none') return {};
    const loaded =
      skin === activeSkin
        ? {}
        : {
            emulsifySkin: { name: skin, css: await loadSkinStyles(skin) },
          };
    if (abortSignal?.aborted || id === settingsGuide) return loaded;

    const applied = readAppliedSettings(window, { tokens, components }, skin);
    if (applied?.root['--ff-heading']?.includes('Source Serif 4')) {
      // A fallback heading can wrap to an extra line at narrow widths.
      // Alternate stylesheets register their faces after the built ones.
      if (loaded.emulsifySkin) await applySkin(skin, loaded.emulsifySkin.css);
      const faces = Array.from(document.fonts ?? []).filter(
        /**
         * Select the Latin face for the preview headings. Google starts
         * its Latin range at U+0000, which Chrome serializes as U+0.
         * @param {FontFace} face - Registered font.
         * @returns {boolean} Whether this face matches the Serif preset.
         */
        (face) =>
          face.family === 'Source Serif 4' &&
          /(?:^|,)\s*U\+0+-/iu.test(face.unicodeRange),
      );
      const serif = loaded.emulsifySkin ? faces.at(-1) : faces[0];
      try {
        await serif?.load();
      } catch {
        // Keep the browser's serif fallback when the font is unavailable.
      }
    }
    return loaded;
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
      setPreviewLayers(activeSkin === 'none', useSystem);
      console.error(`Could not load the Storybook skin "${skin}".`, error);
    }
  }

  /**
   * Paint an applied snapshot only while the viewer has selected it.
   * @param {object|null} preview - Applied preview, or null for an installed choice.
   */
  function applyColorwayPreview(preview) {
    stopPreview?.();
    stopPreview = preview && paintPreview(preview, pageVariation);
  }

  /** A direct iframe has no manager to broadcast global changes. */
  function onPreviewChange() {
    applyColorwayPreview(readPreview());
  }

  /** Keep the editor's specimen isolated from the snapshot used by other stories. */
  function applySettings() {
    const { head } = document;
    const current = head.querySelector(settingsStyle);
    const file =
      storyId === settingsGuide
        ? undefined
        : readAppliedSettings(window, { tokens, components }, toolbarSkin);
    if (!file) {
      current?.remove();
      head.removeAttribute('data-emulsify-settings');
      return;
    }
    if (current?.textContent === file.css) return;
    const style = current ?? document.createElement('style');
    style.dataset.emulsifySettings = file.skin;
    style.textContent = file.css;
    if (!current) head.append(style);
    head.dataset.emulsifySettings = file.skin;
  }

  /**
   * Applies the guide's specimen skin or the selected toolbar skin.
   * @param {{name: string, css: string}} [loadedSkin] - Prefetched toolbar skin.
   */
  function applyPreviewSkin(loadedSkin) {
    const skin = guideSkin ?? toolbarSkin;
    if (unlayered) {
      document.head.toggleAttribute('data-emulsify-system', useSystem);
    } else {
      setPreviewLayers(skin === 'none' || skin !== activeSkin, useSystem);
    }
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
        description: unlayered
          ? `Skin is fixed to ${skinItems[0].title} because this build uses unlayered CSS. Rebuild to change skins.`
          : 'Preview an installed skin or the component structure.',
        toolbar: {
          icon: 'paintbrush',
          ...(unlayered && { title: skinItems[0].title }),
          dynamicTitle: true,
          items: skinItems,
        },
      },
      colorway: {
        name: 'Container Colorway',
        description: 'Container Colorway',
        toolbar: colorwayToolbar
          ? undefined
          : {
              icon: 'circlehollow',
              title: installedColorways.selected.title,
              dynamicTitle: true,
              items: installedColorways.items,
            },
      },
      colorwayVariation: {
        name: 'Container Colorway Variation',
        description: 'Container Colorway Variation',
        toolbar: colorwayToolbar
          ? undefined
          : {
              icon: 'contrast',
              title: 'Light',
              dynamicTitle: true,
              items: [
                { value: 'light', title: 'Light' },
                { value: 'dark', title: 'Dark' },
              ],
            },
      },
    },
    initialGlobals: {
      skin: activeSkin,
      colorway: initialColorway(),
      colorwayVariation: 'light',
    },
    loaders: [preloadSkin],
    decorators: [
      /**
       * Applies the selected skin and colorway before the story renders.
       *
       * @param {Function} Story - The rendered Storybook story.
       * @param {object} context - The Storybook context.
       * @param {string} context.id - The Storybook story ID.
       * @param {object} context.globals - Storybook preview globals.
       * @param {string} context.globals.colorway - The requested colorway.
       * @param {string} context.globals.skin - The selected skin.
       * @param {object} [context.userGlobals] - Viewer selection before full-page overrides.
       * @param {object} [context.storyGlobals] - Fixed globals on full-page examples.
       * @param {object} [context.loaded] - Values from Storybook loaders.
       * @returns {React.ReactElement} The wrapped story.
       */
      (Story, { id, globals, userGlobals = globals, storyGlobals, loaded }) => {
        const { colorway, skin } = globals;
        if (useSystem === undefined) {
          window.addEventListener(previewChange, onPreviewChange);
          window.addEventListener(skinSettingsChange, applySettings);
          window.addEventListener(
            'emulsify:skin-settings-skin-change',
            applyGuideSkin,
          );
        }
        const snapshot = readPreview();
        const active =
          snapshot?.name === userGlobals.colorway ? snapshot : null;
        pageVariation = storyGlobals?.colorway
          ? userGlobals.colorwayVariation === 'dark'
            ? 'dark'
            : 'light'
          : undefined;
        useSystem =
          !active &&
          (colorway === 'system' ||
            installedColorways.selected.value === 'system');
        const nextToolbarSkin = skinNames.has(skin) ? skin : activeSkin;
        if (storyId !== id || toolbarSkin !== nextToolbarSkin)
          guideSkin = undefined;
        toolbarSkin = nextToolbarSkin;
        storyId = id;
        applyPreviewSkin(loaded?.emulsifySkin);
        applyColorwayPreview(active);
        applySettings();
        return Story();
      },
    ],
  };
}
