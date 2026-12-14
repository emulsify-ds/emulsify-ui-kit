/**
 * @file Edits skin tokens, density, and hooks and transfers the draft to Storybook or a project.
 */

import components from '../components/components.json' with { type: 'json' };
import summary from '../components/components.summary.json' with { type: 'json' };
import tokens from '../base/tokens/tokens.json' with { type: 'json' };
import './copy-usage.js';
import {
  exportSkinFigma,
  exportSkinTokens,
  importSkinTokens,
} from './skin-settings-design-exports.js';
import {
  parseSkinSettingsFile,
  readSkinSettingsDraft,
  writeSkinSettingsDraft,
  writeSkinSettingsFile,
} from './skin-settings-file.js';
import { initSkinSettingsFonts } from './skin-settings-fonts.js';
import { initSkinSettingsHooks } from './skin-settings-hooks.js';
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
const componentHookNames = new Set();
for (const { styling } of [...components.components, ...components.layouts]) {
  for (const name of Object.keys(styling?.customProperties ?? {}))
    componentHookNames.add(name);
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
 * @returns {object} Initial Skin Settings story context.
 */
export function skinSettingsContext() {
  return {
    ...themingSpecimenContext(),
    skins: { ...tokens.skins, none: { label: 'Structure only' } },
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
 * @param {string} fallbackSkin - Editor skin if the original is absent here.
 * @returns {object} Draft understood by the editor.
 */
function draftFromCss({ skin: fileSkin, root, settings }, fallbackSkin) {
  const skin =
    fileSkin === 'none' || Object.hasOwn(tokens.skins, fileSkin)
      ? fileSkin
      : fallbackSkin;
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
    const entries = Object.entries(root);
    let matches = Object.keys(resolved).length === entries.length;
    for (const [key, value] of entries) {
      if (resolved[key] !== value) matches = false;
    }
    if (matches) return { skin, density, overrides };
  }
  return { skin, density: 1, overrides: root };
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
 * Writes an input's description and connects it to the visible CSS token name.
 * @param {Document} document - Preview document.
 * @param {object} token - Token reference entry.
 * @param {string} labelText - Field description for density or the CSS name.
 * @returns {HTMLLabelElement} Token label with its editable input and help.
 */
function tokenField(document, token, labelText) {
  const label = document.createElement('label');
  label.className = 'sb-colorway-builder__field';
  const input = document.createElement('input');
  input.dataset.skinToken = token.name;
  input.autocomplete = 'off';
  const help = document.createElement('span');
  help.id = `skin-settings-token-${token.name.slice(2)}`;
  input.setAttribute('aria-describedby', help.id);
  label.append(labelText, input, help);
  return label;
}

/**
 * Draws the contract groups and density fields once so edits retain focus.
 * @param {HTMLElement} editor - Root Skin Settings section.
 */
function renderFields(editor) {
  const { ownerDocument: document } = editor;
  const tokenFields = editor.querySelector('[data-skin-settings-token-fields]');
  const densityFields = editor.querySelector(
    '[data-skin-settings-density-fields]',
  );
  const groups = new Map();
  for (const token of skinTokens) {
    const [group] = token.path;
    if (!groups.has(group)) {
      const fieldset = document.createElement('fieldset');
      const legend = document.createElement('legend');
      const fields = document.createElement('div');
      fields.className = 'sb-colorway-builder__fields';
      legend.textContent = title(group);
      fieldset.append(legend, fields);
      tokenFields.append(fieldset);
      groups.set(group, fields);
    }
    groups.get(group).append(tokenField(document, token, token.name));
  }
  for (const token of densityTokens) {
    const label =
      token.name === '--space-section'
        ? 'Section Rhythm'
        : title(token.name.slice(2));
    densityFields.append(tokenField(document, token, label));
  }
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
  const theme = get('[data-skin-settings-theme]');
  const variation = get('[data-skin-settings-variation]');
  const specimen = get('[data-colorway-builder-specimen]');
  const hooks = get('[data-skin-settings-hooks]');
  const status = get('[data-skin-settings-status]');
  const transfer = get('[data-skin-settings-transfer]');
  const transferStatus = get('[data-skin-settings-transfer-status]');
  const file = get('[data-skin-settings-file]');
  const paste = get('[data-skin-settings-paste]');
  const installedSkin =
    activeSkin === 'none' || Object.hasOwn(tokens.skins, activeSkin)
      ? activeSkin
      : skin.value;
  const saved = !preset && readSkinSettingsDraft(view, context);
  let draft = saved
    ? draftFromCss(saved, installedSkin)
    : {
        skin: installedSkin,
        ...(Object.hasOwn(skinSettingsPresets, preset)
          ? skinSettingsPresets[preset]
          : skinSettingsPresets.None),
      };
  let readNumber = 0;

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
      theme.value,
      variation.value,
    );
    const values = settingsDeclarations(draft, tokens);
    paint.removeAttribute('style');
    for (const [name, value] of Object.entries(values))
      paint.style.setProperty(name, value);
  }

  /** Paints the specimen and keeps current control values and defaults visible. */
  function refresh() {
    skin.value = draft.skin;
    factor.value = String(draft.density);
    paintSpecimen();
    for (const token of [...skinTokens, ...densityTokens]) {
      const input = get(`[data-skin-token="${token.name}"]`);
      const value = tokenDefault(token, draft.skin);
      input.value = draft.overrides[token.name] ?? '';
      input.placeholder = value;
      input.removeAttribute('aria-invalid');
      document.getElementById(
        input.getAttribute('aria-describedby'),
      ).textContent = `${token.description} Default: ${value}.`;
    }
  }

  /**
   * Returns the current controls without exposing mutable draft state.
   * @returns {object} Copy of the settings draft.
   */
  function getSettings() {
    return { ...draft, overrides: { ...draft.overrides } };
  }

  /**
   * Validates an edit before saving and repainting the specimen.
   * @param {object} next - Proposed draft.
   */
  function setSettings(next) {
    const css = settingsCss(next);
    const skinChanged = draft.skin !== next.skin;
    draft = next;
    presets.value = 'Custom';
    refresh();
    if (!hooks.contains(document.activeElement) || skinChanged) refreshHooks();
    if (skinChanged) previewSkin();
    writeSkinSettingsDraft(view, css, context);
  }

  /**
   * Collects the names of the chosen skin's package hooks.
   * @param {string} name - Skin slug from the editor.
   * @returns {string[]} Documented package hooks.
   */
  function hookNames(name) {
    const names = [];
    for (const hook of tokens.skins[name]?.hooks ?? [])
      names.push(hook.name ?? hook);
    return names;
  }

  /** Makes the current settings available when the linked component opens. */
  function previewComponent() {
    writeSkinSettingsDraft(view, settingsCss(draft), context);
  }

  renderFields(editor);
  const builder = { getSettings, setSettings };
  const refreshHooks = initSkinSettingsHooks(hooks, builder, previewComponent);
  initSkinSettingsFonts(editor, builder);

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
      target !== theme &&
      target !== variation &&
      !target.dataset.skinToken
    )
      return;
    try {
      if (target === skin) {
        next.skin = skin.value;
        const currentSkinHooks = hookNames(draft.skin);
        const nextSkinHooks = hookNames(next.skin);
        for (const name of currentSkinHooks) {
          if (!nextSkinHooks.includes(name) && !componentHookNames.has(name))
            delete next.overrides[name];
        }
        announcement = `Previewing ${skin.selectedOptions[0].text}.`;
      } else if (target === presets) {
        const chosen = presets.value;
        Object.assign(next, skinSettingsPresets[chosen]);
        setSettings(next);
        presets.value = chosen;
        status.textContent = `${chosen} preset applied.`;
        return;
      } else if (target === factor) {
        next.density = factor.valueAsNumber;
        for (const { name } of spacing) delete next.overrides[name];
        announcement = `Spacing factor set to ${factor.value}.`;
      } else if (target === theme || target === variation) {
        paintSpecimen();
        status.textContent = `Previewing ${theme.selectedOptions[0].text}, ${variation.value}.`;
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
      setSettings(next);
      target.removeAttribute('aria-invalid');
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
      : draftFromCss(parseSkinSettingsFile(source, context), draft.skin);
    setSettings(next);
    transferStatus.textContent = 'Settings imported.';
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

  presets.value = saved ? 'Custom' : (preset ?? 'None');
  refresh();
  if (draft.skin !== installedSkin) previewSkin();
  editor.addEventListener('change', edit);
  transfer.addEventListener('click', transferAction);
  file.addEventListener('change', readFile);
  editor.dataset.ready = '';
}
