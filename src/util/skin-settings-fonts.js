/**
 * @file Previews local fonts in Storybook from their bytes and prepares install snippets.
 */

const formats = {
  woff2: ['woff2', 'font/woff2'],
  woff: ['woff', 'font/woff'],
  ttf: ['truetype', 'font/ttf'],
  otf: ['opentype', 'font/otf'],
};
const fallback = 'Inter, "Inter Fallback", system-ui, sans-serif';

/**
 * Describes one local file without putting any file data in the outputs.
 * @param {string} name - Filename selected in the browser.
 * @returns {object|null} CSS rule, stack, preload tag, and family for a supported file.
 */
function fontSnippets(name) {
  const match = /\.(woff2?|ttf|otf)$/iu.exec(name);
  if (!match) return null;
  const [, extension] = match;
  const basename = name.slice(0, match.index);
  const [format, type] = formats[extension.toLowerCase()];
  const family =
    basename.replace(/[^\p{L}\p{N}_ .-]+/gu, ' ').trim() || 'Local Font';
  const url = `/assets/fonts/${encodeURIComponent(name)}`;
  return {
    family,
    stack: `"${family}", ${fallback}`,
    css: [
      '@font-face {',
      `  font-family: "${family}";`,
      '  font-display: swap;',
      `  src: url("${url}") format("${format}");`,
      '}',
    ].join('\n'),
    preload: `<link rel="preload" href="${url}" as="font" type="${type}" crossorigin>`,
  };
}

/**
 * Enables file preview and optional draft stack edits through native controls.
 * @param {HTMLElement} canvas - Storybook preview canvas.
 * @param {object} builder - Skin Settings controller for draft settings.
 * @returns {Function|undefined} Clear local files and snippets on reset or a skin switch.
 */
export function initSkinSettingsFonts(canvas, builder) {
  const panel = canvas.querySelector('[data-skin-settings-local-fonts]');
  if (!panel || panel.hasAttribute('data-fonts-ready')) return;
  panel.setAttribute('data-fonts-ready', '');
  const specimen = canvas.querySelector('[data-colorway-builder-specimen]');
  const { ownerDocument } = panel;
  const view = ownerDocument.defaultView;
  const inputs = [...panel.querySelectorAll('input[type="file"]')];
  const actions = panel.querySelector('[data-skin-settings-font-actions]');
  const status = panel.querySelector('[data-skin-settings-font-status]');
  const snippets = panel.querySelector('[data-skin-settings-font-snippets]');
  const css = panel.querySelector('[data-skin-settings-font-css]');
  const preload = panel.querySelector('[data-skin-settings-font-preload]');
  const loaded = new Map();

  const observer = new view.MutationObserver(
    /** Releases removed font faces when Storybook replaces the story. */
    () => {
      if (!panel.isConnected) clearPreview();
    },
  );

  /** Restores draft type settings and releases fonts and file selections. */
  function clearPreview() {
    for (const input of inputs) {
      input.value = '';
      specimen.style.removeProperty(input.dataset.fontToken);
    }
    for (const { face } of loaded.values()) ownerDocument.fonts.delete(face);
    loaded.clear();
    observer.disconnect();
  }

  /** Writes snippets for the files currently loaded in the specimen. */
  function updateSnippets() {
    const faces = new Set();
    const preloads = new Set();
    const declarations = [];
    for (const input of inputs) {
      const font = loaded.get(input);
      if (!font) continue;
      faces.add(font.css);
      preloads.add(font.preload);
      declarations.push(`  ${input.dataset.fontToken}: ${font.stack};`);
    }
    css.value =
      loaded.size > 0
        ? [...faces, [':root {', ...declarations, '}'].join('\n')].join('\n\n')
        : '';
    preload.value = [...preloads].join('\n');
    panel.querySelector('[data-copy-font-css]').dataset.usage = css.value;
    panel.querySelector('[data-copy-font-preload]').dataset.usage =
      preload.value;
    snippets.hidden = !loaded.size;
  }

  /**
   * Decodes a selected file and applies a private font family to the specimen.
   * @param {Event} event - File input change.
   * @returns {Promise<void>} Completion of the font preview or error status.
   */
  async function previewFont({ currentTarget: input }) {
    const file = input.files[0];
    if (!file) return;
    const info = fontSnippets(file.name);
    if (!info) {
      input.value = '';
      status.textContent = 'Choose a WOFF2, WOFF, TTF, or OTF font.';
      return;
    }
    const token = input.dataset.fontToken;
    const alias = `Emulsify ${token.slice(5)} Font Preview`;
    status.textContent = `Loading ${file.name}…`;
    try {
      const bytes = await file.arrayBuffer();
      if (input.files[0] !== file || !panel.isConnected) return;
      const face = new view.FontFace(alias, bytes);
      await face.load();
      if (input.files[0] !== file || !panel.isConnected) return;
      const previous = loaded.get(input);
      ownerDocument.fonts.add(face);
      if (previous) ownerDocument.fonts.delete(previous.face);
      loaded.set(input, { ...info, face });
      specimen.style.setProperty(token, `"${alias}", ${fallback}`);
      observer.observe(canvas, { childList: true, subtree: true });
      updateSnippets();
      status.textContent = `${info.family} is ready in the specimen.`;
    } catch {
      if (input.files[0] !== file || !panel.isConnected) return;
      input.value = '';
      status.textContent = `Could not load ${file.name}. Choose a valid font file.`;
    }
  }

  /**
   * Adds the public stacks to the draft or clears the temporary local preview.
   * @param {MouseEvent} event - Helper button activation.
   */
  function handleAction({ target }) {
    const action = target.closest('[data-font-action]')?.dataset.fontAction;
    if (action === 'use') {
      const settings = builder.getSettings();
      for (const [input, font] of loaded) {
        settings.overrides[input.dataset.fontToken] = font.stack;
      }
      builder.setSettings(settings);
      status.textContent = 'Font stacks added to the draft.';
    } else if (action === 'clear') {
      clearPreview();
      updateSnippets();
      status.textContent = 'Local font preview cleared.';
    }
  }

  for (const input of inputs) input.addEventListener('change', previewFont);
  actions.addEventListener('click', handleAction);
  /** Also clear public snippet text when switching the draft. */
  function resetFonts() {
    clearPreview();
    updateSnippets();
    status.textContent = '';
  }
  return resetFonts;
}
