/**
 * @file Edits skin tokens, density, and hooks and transfers the draft to Storybook or a project.
 */

import components from '../components/components.json' with { type: 'json' };
import summary from '../components/components.summary.json' with { type: 'json' };
import tokens from '../base/tokens/tokens.json' with { type: 'json' };
import './copy-usage.js';
import { editorFragment, editorHelp } from './storybook-editor-controls.js';
import {
  exportSkinFigma,
  exportSkinTokens,
  importSkinTokens,
} from './skin-settings-design-exports.js';
import {
  applySkinSettings,
  clearSkinSettings,
  parseSkinSettingsFile,
  readAppliedSettings,
  readSkinSettingsDraft,
  writeSkinSettingsDraft,
  writeSkinSettingsFile,
} from './skin-settings-file.js';
import { initSkinSettingsFonts } from './skin-settings-fonts.js';
import { initSkinSettingsHooks } from './storybook-skin-settings-hooks.js';
import {
  settingsDeclarations,
  skinSettingsPresets,
} from './skin-settings-presets.js';
import { downloadStorybookFile } from './storybook-download.js';
import {
  selectSpecimenColorway,
  themingSpecimenContext,
} from './storybook-theming-specimen.js';

const context = { tokens, components };
const skinTokens = [];
const densityTokens = [];
const spacing = [];
for (const token of tokens.reference) {
  if (token.tier === 'skin') skinTokens.push(token);
  if (
    /^(?:--space-section|--content-width(?:-narrow|-wide|-full)?)$/u.test(
      token.name,
    )
  )
    densityTokens.push(token);
  if (/^--space-\d+$/u.test(token.name)) spacing.push(token);
}
const initialized = new WeakSet();

/**
 * Names a token group or a spacing control for the editor.
 * @param {string} name - Hyphen-delimited label.
 * @returns {string} Display label.
 */
function title(name) {
  const words = [];
  for (const word of name.split('-'))
    words.push(word.charAt(0).toUpperCase() + word.slice(1));
  return words.join(' ');
}

/**
 * Supplies the installed skin roster and specimen defaults to Twig.
 * @param {object} selection - Installed colorway and variation from Storybook.
 * @param {string} [selection.colorway] - Installed Container Colorway.
 * @param {string} [selection.colorwayVariation] - Light or dark.
 * @param {string} [unlayeredSkin] - The only skin the preview can render.
 * @returns {object} Initial Skin Settings story context.
 */
export function skinSettingsContext(
  { colorway, colorwayVariation } = {},
  unlayeredSkin,
) {
  const skins = { ...tokens.skins, none: { label: 'Structure only' } };
  return {
    ...themingSpecimenContext(colorway),
    colorway,
    colorwayVariation,
    skins: unlayeredSkin ? { [unlayeredSkin]: skins[unlayeredSkin] } : skins,
    presets: Object.keys(skinSettingsPresets),
  };
}

/**
 * Serializes a complete draft after validating the file's CSS declarations.
 * @param {object} draft - Skin, density factor, and token or hook overrides.
 * @returns {string} Portable settings CSS.
 */
function settingsCss(draft) {
  const { skin, density, overrides } = draft;
  if (!Number.isFinite(density) || density < 0.25 || density > 4) {
    throw new Error('Use a spacing factor between 0.25 and 4.');
  }
  return writeSkinSettingsFile(
    {
      skin,
      version: summary.version,
      settings: { density, overrides },
      root: settingsDeclarations(draft, tokens),
    },
    context,
  );
}

/**
 * Restores editor controls from CSS, including independently edited settings files.
 * @param {object} file - Parsed skin settings file and optional editor metadata.
 * @param {string} file.skin - Skin name recorded in the file.
 * @param {object} file.root - Validated CSS declarations.
 * @param {object} file.settings - Optional density and override controls.
 * @param {string} [file.notice] - Message about converted legacy settings.
 * @returns {object} Draft understood by the editor.
 */
function draftFromCss({ skin, root, settings, notice }) {
  if (!Object.hasOwn(tokens.skins, skin)) {
    throw new Error(
      `Choose settings for an installed skin. Cannot edit "${skin}".`,
    );
  }
  const { density, overrides } = settings ?? {};
  if (
    Number.isFinite(density) &&
    density >= 0.25 &&
    density <= 4 &&
    overrides &&
    typeof overrides === 'object' &&
    !Array.isArray(overrides)
  ) {
    const resolved = settingsDeclarations({ density, overrides }, tokens);
    if (sameValues(resolved, root)) return { skin, density, overrides, notice };
  }
  return { skin, density: 1, overrides: root, notice };
}

/**
 * Compare actual values so reordering a saved draft does not mark it changed.
 * @param {object} a - First set of declarations.
 * @param {object} b - Second set of declarations.
 * @returns {boolean} Whether both sets have the same names and values.
 */
function sameValues(a, b) {
  if (Object.keys(a).length !== Object.keys(b).length) return false;
  for (const [name, value] of Object.entries(a))
    if (b[name] !== value) return false;
  return true;
}

/**
 * Returns a token's value before draft overrides.
 * @param {object} token - Reference entry for this custom property.
 * @param {string} skin - Installed skin name or none.
 * @returns {string} Default CSS value.
 */
function tokenDefault(token, skin) {
  return token.tier === 'skin'
    ? (token.value[skin] ?? token.neutral)
    : token.value;
}

/**
 * Describe a field and its help without baking mutable draft values into it.
 * @param {object} token - Skin or density token.
 * @param {string} label - Visible control name.
 * @returns {object} Stable field identity and initial help for Form Input.
 */
function tokenField(token, label) {
  return {
    id: `skin-settings-value-${token.name.slice(2)}`,
    name: token.name,
    help: token.description || token.name,
    label,
  };
}

/**
 * Render token groups once. Subsequent edits only update values and help.
 * @param {HTMLElement} editor - Root Skin Settings section.
 */
function renderFields(editor) {
  const groups = new Map();
  for (const token of skinTokens) {
    const [key] = token.path;
    if (!groups.has(key)) groups.set(key, { title: title(key), fields: [] });
    groups.get(key).fields.push(tokenField(token, token.name));
  }
  const fields = [];
  for (const token of densityTokens) {
    const label =
      token.name === '--space-section'
        ? 'Section Rhythm'
        : title(token.name.slice(2));
    fields.push(tokenField(token, label));
  }
  editor.querySelector('[data-skin-settings-token-fields]').append(
    editorFragment(editor.ownerDocument, 'tokens', {
      groups: [...groups.values()],
    }),
  );
  editor
    .querySelector('[data-skin-settings-density-fields]')
    .append(
      editorFragment(editor.ownerDocument, 'tokens', { groups: [{ fields }] }),
    );
}

/**
 * Starts an accessible settings editor with an isolated specimen and saved draft.
 * @param {HTMLElement} canvas - Storybook's canvas container.
 * @param {object} options - The active skin and optional snapshot preset.
 * @param {string} options.activeSkin - Skin selected in the Storybook toolbar.
 * @param {string} options.preset - Explicit preset for a snapshot.
 */
export function initSkinSettings(canvas, { activeSkin, preset } = {}) {
  const editor = canvas.querySelector('.js-skin-settings');
  if (!editor || initialized.has(editor)) return;
  initialized.add(editor);

  const document = editor.ownerDocument;
  const view = document.defaultView;
  /**
   * Finds a control within this editor.
   * @param {string} selector - Control selector.
   * @returns {Element} Matching control.
   */
  const get = (selector) => editor.querySelector(selector);
  const skin = get('[data-skin-settings-skin]');
  const presets = get('[data-skin-settings-preset]');
  const factor = get('[data-skin-settings-factor]');
  const colorway = get('[data-skin-settings-theme]');
  const variation = get('[data-skin-settings-variation]');
  const specimen = get('[data-colorway-builder-specimen]');
  const hooks = get('[data-skin-settings-hooks]');
  const status = get('[data-skin-settings-status]');
  const actions = get('[data-skin-settings-actions]');
  const applied = get('[data-skin-settings-applied]');
  const storage = get('[data-skin-settings-storage]');
  const transfer = get('[data-skin-settings-transfer]');
  const transferStatus = get('[data-skin-settings-transfer-status]');
  const file = get('[data-skin-settings-file]');
  const paste = get('[data-skin-settings-paste]');
  const available = new Set();
  for (const option of skin.options) available.add(option.value);
  const installedSkin = available.has(activeSkin) ? activeSkin : skin.value;
  let draft = loadDraft(installedSkin, preset);
  status.textContent = draft.notice ?? '';
  let readNumber = 0;

  /**
   * Read the selected skin's own draft. Snapshot presets leave saved drafts alone.
   * @param {string} name - Requested skin or none.
   * @param {string} [snapshot] - Optional preset for a snapshot.
   * @returns {object} Saved edits or the requested starting values.
   */
  function loadDraft(name, snapshot) {
    if (name !== 'none') {
      if (Object.hasOwn(skinSettingsPresets, snapshot))
        return { skin: name, ...skinSettingsPresets[snapshot] };
      const saved = readSkinSettingsDraft(view, context, name);
      if (saved) return draftFromCss(saved);
    }
    return { skin: name, ...skinSettingsPresets.None };
  }

  /** Lets the Storybook preview apply the editor's selected skin just to this story. */
  function previewSkin() {
    view.dispatchEvent(
      new view.CustomEvent('emulsify:skin-settings-skin-change', {
        detail: draft.skin,
      }),
    );
  }

  /** Resolve role-based hooks on the selected Container, including after a switch. */
  function paintSpecimen() {
    const paint = selectSpecimenColorway(
      specimen,
      colorway.value,
      variation.value,
    );
    const values = settingsDeclarations(draft, tokens);
    paint.removeAttribute('style');
    for (const [name, value] of Object.entries(values))
      paint.style.setProperty(name, value);
  }

  /** Keep the tab's applied snapshot visible even as the local draft changes. */
  function showApplied() {
    const preview = readAppliedSettings(view, context, draft.skin);
    const label = skin.selectedOptions[0].text;
    let message = `No settings applied to ${label} in this tab.`;
    if (draft.skin === 'none') {
      message =
        available.size === 1
          ? 'Structure only has no settings.'
          : 'Structure only has no settings. Choose an installed skin to edit a draft.';
    } else if (preview) {
      message = sameValues(preview.root, settingsDeclarations(draft, tokens))
        ? `This draft is applied to ${label} in this tab.`
        : `A different draft is applied to ${label} in this tab. Apply again to update it.`;
    }
    applied.dataset.applied = String(Boolean(preview));
    if (applied.textContent !== message) applied.textContent = message;
  }

  /**
   * Paint valid values while leaving any other invalid fields available to correct.
   * @param {boolean} [replace] - Whether a new draft replaces the entire form.
   */
  function refresh(replace = false) {
    const structure = draft.skin === 'none';
    skin.value = draft.skin;
    presets.disabled = structure;
    for (const button of actions.querySelectorAll('button'))
      button.disabled = structure;
    for (const panel of editor.querySelectorAll(
      '[data-skin-settings-tokens], [data-skin-settings-density], [data-skin-settings-hooks], [data-skin-settings-fonts]',
    ))
      panel.hidden = structure;
    transfer.hidden = structure;
    get('[data-skin-settings-help]').hidden = structure;
    presets.value = 'Custom';
    for (const [name, values] of Object.entries(skinSettingsPresets)) {
      if (
        draft.density === values.density &&
        sameValues(draft.overrides, values.overrides)
      )
        presets.value = name;
    }
    if (replace || !factor.hasAttribute('aria-invalid')) {
      factor.value = String(draft.density);
      factor.removeAttribute('aria-invalid');
    }
    showApplied();
    paintSpecimen();
    for (const token of [...skinTokens, ...densityTokens]) {
      const input = get(`[data-skin-token="${token.name}"]`);
      if (!replace && input.hasAttribute('aria-invalid')) continue;
      const value = tokenDefault(token, draft.skin);
      const current = draft.overrides[token.name] ?? '';
      if (input.value !== current) input.value = current;
      input.placeholder = value;
      input.removeAttribute('aria-invalid');
      const help = editorHelp(
        input,
        `skin-settings-token-${token.name.slice(2)}`,
      );
      const hint = `${token.description} Default: ${value}.`;
      if (help.textContent !== hint) help.textContent = hint;
    }
  }

  /**
   * Returns the current controls without exposing mutable draft state.
   * @returns {object} Copy of the settings draft.
   */
  function getSettings() {
    return {
      skin: draft.skin,
      density: draft.density,
      overrides: { ...draft.overrides },
    };
  }

  /**
   * Replace all controls on a skin switch, reset or import.
   * @param {object} next - The draft to preview.
   */
  function replaceDraft(next) {
    readNumber += 1;
    clearFonts?.();
    const skinChanged = draft.skin !== next.skin;
    draft = next;
    status.textContent = draft.notice ?? '';
    storage.textContent = '';
    transferStatus.textContent = '';
    refresh(true);
    refreshHooks();
    if (skinChanged) previewSkin();
  }

  /**
   * Validate before changing either the saved draft or the specimen.
   * @param {object} next - Proposed draft.
   * @param {boolean} [replace] - Whether to refresh all controls.
   */
  function setSettings(next, replace = false) {
    const saved = writeSkinSettingsDraft(view, settingsCss(next), context);
    if (replace) {
      replaceDraft(next);
    } else {
      draft = next;
      refresh();
    }
    storage.textContent = saved
      ? ''
      : 'Draft storage is unavailable. Download the CSS before leaving this page.';
  }

  /**
   * Only an explicit Apply or Clear changes the tab's preview.
   * @param {MouseEvent} event - Editor action.
   */
  function previewAction({ target }) {
    const action = target.closest('button')?.dataset.skinSettingsAction;
    if (!action || draft.skin === 'none') return;
    try {
      if (action === 'reset') {
        setSettings(loadDraft(draft.skin, 'None'), true);
        status.textContent = 'Draft reset to skin defaults.';
        return;
      }
      if (
        action === 'apply' &&
        get(
          ':is([data-skin-token], [data-hook-name], [data-skin-settings-factor])[aria-invalid="true"]',
        )
      ) {
        status.textContent =
          'Correct invalid settings before applying this draft.';
        return;
      }
      const saved =
        action === 'clear'
          ? clearSkinSettings(view, draft.skin)
          : applySkinSettings(view, settingsCss(draft), context);
      showApplied();
      status.textContent = saved
        ? action === 'clear'
          ? 'Preview cleared. Draft kept.'
          : 'Preview updated.'
        : 'Tab storage is unavailable. Preview changes may be lost on reload.';
    } catch (error) {
      status.textContent = error.message;
    }
  }

  renderFields(editor);
  editorHelp(factor, 'skin-settings-factor-help');
  const builder = { getSettings, setSettings };
  const refreshHooks = initSkinSettingsHooks(hooks, builder);
  const clearFonts = initSkinSettingsFonts(editor, builder);

  /**
   * Commits a labelled field on change after passing the same checks as CSS import.
   * @param {Event} event - Change on an editor field.
   */
  function edit({ target }) {
    const next = getSettings();
    let announcement;
    if (
      target !== skin &&
      target !== presets &&
      target !== factor &&
      target !== colorway &&
      target !== variation &&
      !target.dataset.skinToken
    )
      return;
    try {
      if (target === skin) {
        replaceDraft(loadDraft(skin.value));
        return;
      } else if (target === presets) {
        const chosen = presets.value;
        if (!Object.hasOwn(skinSettingsPresets, chosen)) return;
        setSettings(loadDraft(draft.skin, chosen), true);
        status.textContent = `${chosen} preset loaded into the draft.`;
        return;
      } else if (target === factor) {
        next.density = factor.valueAsNumber;
        for (const { name } of spacing) delete next.overrides[name];
        announcement = `Spacing factor set to ${factor.value}.`;
      } else if (target === colorway || target === variation) {
        paintSpecimen();
        status.textContent = `Previewing ${colorway.selectedOptions[0].text}, ${variation.value}.`;
        return;
      } else if (target.dataset.skinToken) {
        const name = target.dataset.skinToken;
        const value = target.value.trim();
        if (value) next.overrides[name] = value;
        else delete next.overrides[name];
        announcement = value
          ? `${name} set to ${value}.`
          : `${name} restored to its default.`;
      } else return;
      target.removeAttribute('aria-invalid');
      setSettings(next);
      status.textContent = announcement;
    } catch (error) {
      target.setAttribute('aria-invalid', 'true');
      status.textContent = error.message;
    }
  }

  /**
   * Imports either validated settings CSS or a skin token file into the editor.
   * @param {string} source - Pasted or selected file contents.
   */
  function applyImport(source) {
    const next = source.trimStart().startsWith('{')
      ? {
          ...getSettings(),
          overrides: {
            ...draft.overrides,
            ...importSkinTokens(source, skinTokens),
          },
        }
      : draftFromCss(parseSkinSettingsFile(source, context, { migrate: true }));
    if (!available.has(next.skin)) {
      throw new Error(
        `Rebuild Storybook with the "${next.skin}" skin to import these settings.`,
      );
    }
    setSettings(next, true);
    transferStatus.textContent = `Settings imported into the ${skin.selectedOptions[0].text} draft.`;
  }

  /**
   * Handles import, download, and copy controls.
   * @param {MouseEvent} event - Transfer control activation.
   */
  function transferAction({ target }) {
    const button = target.closest('button[data-skin-settings-action]');
    if (!button) return;
    try {
      switch (button.dataset.skinSettingsAction) {
        case 'import':
          readNumber += 1;
          applyImport(paste.value);
          return;
        case 'copy-css':
          button.dataset.usage = settingsCss(draft);
          return;
        case 'download-tokens':
          downloadStorybookFile(
            document,
            exportSkinTokens(draft.overrides, skinTokens),
            `${draft.skin}-settings.tokens.json`,
            'application/json',
          );
          break;
        case 'download-figma': {
          const reference = [...skinTokens, ...densityTokens, ...spacing];
          const values = {};
          for (const token of reference)
            values[token.name] = tokenDefault(token, draft.skin);
          Object.assign(values, settingsDeclarations(draft, tokens));
          downloadStorybookFile(
            document,
            exportSkinFigma(values, reference),
            'skin-settings-figma.zip',
            'application/zip',
          );
          break;
        }
        default:
          downloadStorybookFile(
            document,
            settingsCss(draft),
            `${draft.skin}-settings.css`,
            'text/css',
          );
      }
      transferStatus.textContent = 'Download started.';
    } catch (error) {
      delete button.dataset.usage;
      transferStatus.textContent = error.message;
    }
  }

  /** Reads only the most recently selected file while the editor is mounted. */
  async function readFile() {
    const selected = file.files[0];
    if (!selected) return;
    readNumber += 1;
    const current = readNumber;
    file.value = '';
    try {
      const source = await selected.text();
      if (current === readNumber && editor.isConnected) applyImport(source);
    } catch (error) {
      if (current === readNumber && editor.isConnected)
        transferStatus.textContent = error.message;
    }
  }

  refresh();
  previewSkin();
  actions.addEventListener('click', previewAction);
  editor.addEventListener('change', edit);
  transfer.addEventListener('click', transferAction);
  file.addEventListener('change', readFile);
  editor.dataset.ready = '';
}
