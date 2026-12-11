/**
 * @file Shares Skin and Brand controls across Storybook previews.
 */

import summary from '../components/components.summary.json' with { type: 'json' };
import tokens from '../base/tokens/tokens.json' with { type: 'json' };
import {
  customThemeChange,
  exportBuilderCss,
  readBuilderSettings,
  readThemePreview,
} from './storybook-theme-file.js';

const removedRules = [];
let observer;

/**
 * Removes skin blocks while keeping their original rule positions.
 *
 * @param {CSSStyleSheet|CSSGroupingRule} container - Stylesheet or rule group.
 * @param {Set<CSSStyleSheet|CSSGroupingRule>} visited - Containers already read.
 */
function removeSkinRules(container, visited) {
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
    if (rule instanceof CSSLayerBlockRule && rule.name.endsWith('.skin')) {
      removedRules.push({ container, index, css: rule.cssText });
      container.deleteRule(index);
    } else if (rule instanceof CSSImportRule) {
      removeSkinFromSheet(rule.styleSheet, visited);
    } else if (rule.cssRules) {
      removeSkinRules(rule, visited);
    }
  }
}

/**
 * Checks that a stylesheet can be read from this preview.
 *
 * @param {CSSStyleSheet|null} sheet - A document or imported stylesheet.
 * @param {Set<CSSStyleSheet|CSSGroupingRule>} visited - Containers already read.
 */
function removeSkinFromSheet(sheet, visited) {
  if (
    sheet &&
    (!sheet.href || new URL(sheet.href).origin === location.origin)
  ) {
    removeSkinRules(sheet, visited);
  }
}

/**
 * Clears skin blocks from the stylesheets currently loaded in the preview.
 */
function removePreviewSkin() {
  const visited = new Set();
  for (const sheet of document.styleSheets) removeSkinFromSheet(sheet, visited);
}

/**
 * Applies the selected skin and watches for styles that Vite adds or reloads.
 *
 * @param {string} skin - The current Storybook Skin global.
 */
function setPreviewSkin(skin) {
  if (skin === 'none') {
    if (observer) return;
    removePreviewSkin();
    observer = new MutationObserver(removePreviewSkin);
    observer.observe(document.head, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    document.head.addEventListener('load', removePreviewSkin, true);
  } else if (observer) {
    observer.disconnect();
    observer = undefined;
    document.head.removeEventListener('load', removePreviewSkin, true);
    // Reverse deletion order to restore adjacent blocks at the original indices.
    for (const { container, index, css } of removedRules.reverse()) {
      container.insertRule(css, index);
    }
    removedRules.length = 0;
  }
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
  document.head.append(style);
}

/**
 * Creates preview annotations for the kit's skin and optional project brands.
 *
 * @param {{[name: string]: string}} [brands] - Display names mapped to theme CSS.
 * @returns {object} Storybook global types, initial globals, and decorators.
 */
export function createStorybookTheming(brands = {}) {
  const themes = new Map();
  const brandItems = [{ value: 'emulsify', title: 'Emulsify' }];
  for (const [title, css] of Object.entries(brands)) {
    const value = title.toLowerCase().trim().replace(/\s+/gu, '-');
    if (
      !/^[a-z0-9-]+$/u.test(value) ||
      value === 'emulsify' ||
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

  let selectedBrand;

  /** Uses the tab's temporary preview or the Brand toolbar selection. */
  function applyBrand() {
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

  return {
    globalTypes: {
      skin: {
        name: 'Skin',
        description: 'Preview the Emulsify design or the component structure.',
        toolbar: {
          icon: 'paintbrush',
          dynamicTitle: true,
          items: [
            { value: 'emulsify', title: 'Emulsify' },
            { value: 'none', title: 'Structure only' },
          ],
        },
      },
      brand: {
        name: 'Brand',
        description:
          'Choose a brand to use when a Theme Builder preview is inactive.',
        toolbar: {
          icon: 'circlehollow',
          dynamicTitle: true,
          items: brandItems,
        },
      },
    },
    initialGlobals: { skin: 'emulsify', brand: 'emulsify' },
    decorators: [
      /**
       * Applies the selected theme before the story renders.
       *
       * @param {Function} Story - The rendered Storybook story.
       * @param {object} context - The Storybook context.
       * @param {object} context.globals - Storybook preview globals.
       * @param {string} context.globals.brand - The selected brand.
       * @param {string} context.globals.skin - The selected skin.
       * @returns {React.ReactElement} The wrapped story.
       */
      (Story, { globals: { brand, skin } }) => {
        if (selectedBrand === undefined)
          window.addEventListener(customThemeChange, applyBrand);
        selectedBrand = brand ?? 'emulsify';
        setPreviewSkin(skin);
        applyBrand();
        return Story();
      },
    ],
  };
}
