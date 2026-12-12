/**
 * @file Connects the builder's import and export controls to its saved draft.
 */

import summary from '../components/components.summary.json' with { type: 'json' };
import tokens from '../base/tokens/tokens.json' with { type: 'json' };
import './copy-usage.js';
import {
  exportFigmaVariables,
  exportTokensStudio,
} from './theme-builder-design-exports.js';
import { resolveBuilderDesignTheme } from './theme-builder-design-model.js';
import { initThemeBuilder } from './theme-builder.js';
import { initThemeBuilderHooks } from './theme-builder-hooks.js';
import { initThemeBuilderFonts } from './theme-builder-fonts.js';
import { hasSectionThemeTopologyChange } from './theme-builder-section-themes.js';
import {
  exportBuilderCss,
  exportBuilderOverlay,
  importBuilderTheme,
  readBuilderSettings,
  readThemePreview,
  saveBuilderSettings,
  setThemePreview,
} from './storybook-theme-file.js';

const transferListeners = new WeakMap();

/**
 * Downloads a theme export directly from the preview.
 * @param {Document} document - Storybook preview document.
 * @param {string|Uint8Array} content - CSS, JSON, or ZIP export.
 * @param {string} name - Filename proposed by the browser.
 * @param {string} type - Export MIME type.
 */
function downloadTheme(document, content, name, type) {
  const view = document.defaultView;
  const url = view.URL.createObjectURL(new view.Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    view.setTimeout(
      /** Releases the temporary URL after the browser starts the download. */
      () => {
        view.URL.revokeObjectURL(url);
      },
      0,
    );
  }
}

/**
 * Initializes the story's builder with a saved draft and its transfer controls.
 * @param {HTMLElement} canvas - Storybook canvas element.
 * @param {object} [options] - Story preset options.
 * @param {object} [options.initialSettings] - Explicit story settings for a capture.
 * @param {object} [options.presets] - Named preset settings.
 * @returns {object} Theme Builder controller.
 */
export function initThemeBuilderTransfer(
  canvas,
  { initialSettings, presets } = {},
) {
  const document = canvas.ownerDocument;
  const view = document.defaultView;
  const hooks = canvas.querySelector('[data-theme-builder-hooks]');
  let refreshHooks;
  let updateExports;
  const builder = initThemeBuilder(canvas, {
    initialSettings: initialSettings ??
      readBuilderSettings(view, tokens) ?? { name: 'Emulsify' },
    presets,
    /**
     * Stores the updated draft.
     * @param {object} settings - Updated settings.
     * @returns {void}
     */
    onChange: (settings) => {
      saveBuilderSettings(view, settings, tokens);
      if (!hooks?.contains(document.activeElement)) refreshHooks?.();
      updateExports?.(settings);
    },
  });
  /** Refresh the applied draft before opening the component story. */
  function previewComponent() {
    if (readThemePreview(view, tokens)) {
      setThemePreview(view, builder.getSettings(), tokens);
    }
  }

  if (hooks) {
    refreshHooks = initThemeBuilderHooks(hooks, builder, previewComponent);
  }
  initThemeBuilderFonts(canvas, builder);
  const panel = canvas.querySelector('[data-theme-builder-transfer]');
  const file = panel.querySelector('[data-theme-builder-file]');
  const paste = panel.querySelector('[data-theme-builder-paste]');
  const status = panel.querySelector('[data-theme-builder-transfer-status]');
  const previewStatus = panel.querySelector(
    '[data-theme-builder-preview-status]',
  );
  const overlayOnly = panel.querySelector('[data-theme-builder-overlay-only]');
  const cssButtons = panel.querySelectorAll(
    '[data-theme-builder-action$="-css"]',
  );
  /**
   * Keep the applicable export formats and note aligned with the draft.
   * @param {object} settings - Current builder settings.
   */
  updateExports = (settings) => {
    const needsOverlay = hasSectionThemeTopologyChange(settings, tokens);
    overlayOnly.hidden = !needsOverlay;
    for (const button of cssButtons) button.disabled = needsOverlay;
  };
  updateExports(builder.getSettings());
  transferListeners.get(panel)?.abort();
  const controller = new view.AbortController();
  transferListeners.set(panel, controller);
  const { signal } = controller;
  let sequence = 0;

  /** Announces the applied snapshot when the reader returns to the builder. */
  function announcePreview() {
    const preview = readThemePreview(view, tokens);
    if (preview && document.head.hasAttribute('data-emulsify-theme-none')) {
      previewStatus.textContent = `${preview.name} will appear in this tab when you leave No theme.`;
      return;
    }
    previewStatus.textContent =
      preview &&
      document.head.querySelector(
        '[data-emulsify-brand="theme-builder-preview"]',
      )
        ? `${preview.name} is applied in this tab.`
        : '';
  }

  /**
   * Applies a complete imported draft after all file and setting checks pass.
   * @param {string} text - CSS or JSON to import.
   */
  function importTheme(text) {
    const settings = importBuilderTheme(text, tokens);
    builder.setSettings(settings);
    status.textContent = `Imported ${settings.name}.`;
  }

  panel.addEventListener(
    'click',
    /**
     * Responds to a theme transfer button.
     * @param {MouseEvent} event - Transfer button activation.
     */
    (event) => {
      const button = event.target.closest('button[data-theme-builder-action]');
      if (!button) return;
      const [action, format] = button.dataset.themeBuilderAction.split('-');
      try {
        if (action === 'apply') {
          setThemePreview(view, builder.getSettings(), tokens);
          announcePreview();
          if (!previewStatus.textContent) {
            previewStatus.textContent =
              'Enable the kit’s Storybook theming controls to apply a preview.';
          }
          return;
        }
        if (action === 'clear') {
          setThemePreview(view, undefined, tokens);
          previewStatus.textContent =
            'Preview cleared. Your draft is still available.';
          return;
        }
        if (action === 'import') {
          sequence += 1;
          importTheme(paste.value);
          return;
        }
        const settings = builder.getSettings();
        if (action === 'design') {
          const resolved = resolveBuilderDesignTheme(settings, tokens);
          const figma = format === 'figma';
          const name = figma ? 'figma-variables.zip' : 'tokens-studio.json';
          downloadTheme(
            document,
            figma
              ? exportFigmaVariables(tokens, resolved)
              : exportTokensStudio(tokens, resolved),
            name,
            figma ? 'application/zip' : 'application/json',
          );
          status.textContent = `Downloaded ${name}.`;
          return;
        }
        const css = format === 'css';
        const content = css
          ? exportBuilderCss(settings, tokens, summary.version)
          : exportBuilderOverlay(settings, tokens);
        if (action === 'copy') {
          button.dataset.usage = content;
        } else {
          const slug = settings.name
            .toLowerCase()
            .replace(/[^a-z0-9]+/gu, '-')
            .replace(/^-|-$/gu, '');
          const name = css ? `${slug || 'theme'}.css` : 'brand.tokens.json';
          downloadTheme(
            document,
            content,
            name,
            css ? 'text/css' : 'application/json',
          );
          status.textContent = `Downloaded ${name}.`;
        }
      } catch (error) {
        delete button.dataset.usage;
        status.textContent = error.message;
      }
    },
    { signal },
  );

  file.addEventListener(
    'change',
    /** Reads the selected theme file and reports import errors. */
    async () => {
      const selected = file.files[0];
      if (!selected) return;
      sequence += 1;
      const read = sequence;
      file.value = '';
      try {
        const text = await selected.text();
        if (read === sequence && !signal.aborted) importTheme(text);
      } catch (error) {
        if (read === sequence && !signal.aborted)
          status.textContent = error.message;
      }
    },
    { signal },
  );

  panel.hidden = false;
  announcePreview();
  return builder;
}
