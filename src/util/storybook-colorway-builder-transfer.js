/**
 * @file Connects the builder's import and export controls to its saved draft.
 */

import summary from '../components/components.summary.json' with { type: 'json' };
import tokens from '../base/tokens/tokens.json' with { type: 'json' };
import './copy-usage.js';
import { downloadStorybookFile } from './storybook-download.js';
import {
  exportFigmaVariables,
  exportTokensStudio,
} from './colorway-builder-design-exports.js';
import { resolveBuilderDesignColorway } from './colorway-builder-design-model.js';
import { initColorwayBuilder } from './colorway-builder.js';
import { hasColorwayTopologyChange } from './colorway-builder-mappings.js';
import {
  exportBuilderCss,
  exportBuilderOverlay,
  importBuilderColorway,
  readBuilderSettings,
  readColorwayPreview,
  saveBuilderSettings,
  setColorwayPreview,
} from './storybook-colorway-file.js';

const transferListeners = new WeakMap();

/**
 * Initializes the story's builder with a saved draft and its transfer controls.
 * @param {HTMLElement} canvas - Storybook canvas element.
 * @param {object} [options] - Story capture options.
 * @param {object} [options.initialSettings] - Explicit story settings for a capture.
 * @returns {object} Colorway Builder controller.
 */
export function initColorwayBuilderTransfer(canvas, { initialSettings } = {}) {
  const document = canvas.ownerDocument;
  const view = document.defaultView;
  let updateExports;
  const notices = [];
  const report = notices.push.bind(notices);
  const builder = initColorwayBuilder(canvas, {
    initialSettings:
      initialSettings ?? readBuilderSettings(view, tokens, report) ?? {},
    /**
     * Stores the updated draft.
     * @param {object} settings - Updated settings.
     * @returns {void}
     */
    onChange: (settings) => {
      saveBuilderSettings(view, settings, tokens);
      updateExports?.(settings);
    },
  });
  const panel = canvas.querySelector('[data-colorway-builder-transfer]');
  const file = panel.querySelector('[data-colorway-builder-file]');
  const paste = panel.querySelector('[data-colorway-builder-paste]');
  const status = panel.querySelector('[data-colorway-builder-transfer-status]');
  const previewStatus = panel.querySelector(
    '[data-colorway-builder-preview-status]',
  );
  const overlayOnly = panel.querySelector(
    '[data-colorway-builder-overlay-only]',
  );
  const cssButtons = panel.querySelectorAll(
    '[data-colorway-builder-action$="-css"]',
  );
  /**
   * Keep the applicable export formats and note aligned with the draft.
   * @param {object} settings - Current builder settings.
   */
  updateExports = (settings) => {
    const needsOverlay = hasColorwayTopologyChange(settings, tokens);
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
    const preview = readColorwayPreview(view, tokens, report);
    if (preview && document.head.hasAttribute('data-emulsify-system')) {
      previewStatus.textContent = `System colors are active. ${preview.name} needs an installed colorway.`;
      return;
    }
    previewStatus.textContent =
      preview && document.head.querySelector('[data-emulsify-colorway-preview]')
        ? `${preview.name} is applied in this tab.`
        : '';
  }

  /**
   * Applies a complete imported draft after all file and setting checks pass.
   * @param {string} text - CSS or JSON to import.
   */
  function importDraft(text) {
    const messages = [];
    const settings = importBuilderColorway(
      text,
      tokens,
      messages.push.bind(messages),
    );
    builder.setSettings(settings);
    status.textContent = [`Imported ${settings.name}.`, ...messages].join(' ');
  }

  panel.addEventListener(
    'click',
    /**
     * Responds to a colorway transfer button.
     * @param {MouseEvent} event - Transfer button activation.
     */
    (event) => {
      const button = event.target.closest(
        'button[data-colorway-builder-action]',
      );
      if (!button) return;
      const [action, format] = button.dataset.colorwayBuilderAction.split('-');
      try {
        if (action === 'apply') {
          setColorwayPreview(view, builder.getSettings(), tokens);
          announcePreview();
          if (!previewStatus.textContent) {
            previewStatus.textContent =
              'Enable the kit’s Storybook theming controls to apply a preview.';
          }
          return;
        }
        if (action === 'clear') {
          setColorwayPreview(view, undefined, tokens);
          previewStatus.textContent =
            'Preview cleared. Your draft is still available.';
          return;
        }
        if (action === 'import') {
          sequence += 1;
          importDraft(paste.value);
          return;
        }
        const settings = builder.getSettings();
        if (action === 'design') {
          const resolved = resolveBuilderDesignColorway(settings, tokens);
          const figma = format === 'figma';
          const name = figma ? 'figma-variables.zip' : 'tokens-studio.json';
          downloadStorybookFile(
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
          const name = css ? `${slug || 'colorway'}.css` : 'brand.tokens.json';
          downloadStorybookFile(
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
    /** Reads the selected colorway file and reports import errors. */
    async () => {
      const selected = file.files[0];
      if (!selected) return;
      sequence += 1;
      const read = sequence;
      file.value = '';
      try {
        const text = await selected.text();
        if (read === sequence && !signal.aborted) importDraft(text);
      } catch (error) {
        if (read === sequence && !signal.aborted)
          status.textContent = error.message;
      }
    },
    { signal },
  );

  panel.hidden = false;
  announcePreview();
  if (notices.length) {
    canvas.querySelector('[data-colorway-builder-input-status]').textContent =
      notices.join(' ');
  }
  return builder;
}
