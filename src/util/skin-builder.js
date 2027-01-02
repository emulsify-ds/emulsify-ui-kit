/**
 * @file Keep one editable skin separate from the snapshot applied to Storybook.
 */
import './copy-usage.js';
import { editorFragment } from './storybook-editor-controls.js';
import { downloadStorybookFile } from './storybook-download.js';
import { validateSkinFile } from './skin-file.js';
import { exportSkinFigma } from './skin-builder-design-exports.js';
import { initSkinBuilderFonts } from './skin-builder-fonts.js';
import {
  cardSettings,
  context,
  editField,
  fieldDefaults,
  fieldValue,
  initial,
  mainFields,
  moreFields,
  switchParent,
} from './skin-builder-fields.js';
import {
  applySkinPreview,
  clearSkinPreview,
  parentSkin,
  previewValues,
  readSkinPreview,
  selectSkin,
  skinPreviewCss,
} from './storybook-skin-preview.js';

const { tokens, components } = context;
const tokenNames = new Set();
for (const token of tokens.reference) {
  if (token.tier === 'skin') tokenNames.add(token.name);
}
const choices = {
  air: 'Soft corners and glass',
  classic: 'Crisp edges and solid fills',
};
let memory;
let undo;
let message = '';

/**
 * Render only controls the active Storybook can use.
 * @param {object} selection - The current colorway and variation.
 * @param {string} skin - Toolbar selection.
 * @param {string} [fixed] - Only skin in an unlayered build.
 * @returns {object} Context for the editor and specimen.
 */
export function skinBuilderContext(selection, skin, fixed) {
  const active = fixed || parentSkin(skin) || 'air';
  const available =
    Object.hasOwn(choices, active) && Object.hasOwn(tokens.skins, active);
  const parents = [];
  for (const [name, note] of Object.entries(choices)) {
    parents.push({
      name,
      note,
      title: name === 'air' ? 'Air' : 'Classic',
      selected: name === active,
      available:
        Object.hasOwn(tokens.skins, name) && (!fixed || fixed === name),
    });
  }
  return {
    ...selection,
    selectedSkin: skin,
    fixedSkin: fixed,
    parents,
    available,
    groups: available ? mainFields(active, selection.colorwayVariation) : [],
  };
}

/**
 * Split changes by destination. The label can include spaces and capitals.
 * @param {object} draft - One parent's changes.
 * @param {string} draft.skin - Starting skin.
 * @param {object} draft.overrides - CSS properties set by the user.
 * @param {string} draft.label - Human name.
 * @returns {object} File accepted by skin:new.
 */
export function skinDownload({ skin, overrides, label }) {
  const name = label.trim().toLowerCase().replace(/\s+/gu, '-');
  const file = {
    name,
    label: label.trim(),
    extends: skin,
    version: components.version,
    tokens: {},
    settings: cardSettings(skin, overrides),
  };
  for (const [key, value] of Object.entries(overrides)) {
    const target = tokenNames.has(key) ? file.tokens : file.settings;
    target[key] = value;
  }
  return validateSkinFile(file, context);
}

/**
 * Check edited CSS independently of the unfinished name.
 * @param {string} skin - Installed starting skin.
 * @param {object} overrides - Explicit changes.
 */
function checkValues(skin, overrides) {
  let label = 'draft';
  while (Object.hasOwn(tokens.skins, label)) label += '-skin';
  skinDownload({ skin, label, overrides });
}

/**
 * Fill both controls without replacing the focused element.
 * @param {HTMLElement} node - Setting row.
 * @param {object} field - Control definition.
 * @param {object} draft - Current valid changes.
 * @param {HTMLElement} [source] - Editing control whose selection must stay put.
 */
function fill(node, field, draft, source) {
  const input = node.querySelector('[data-edit]');
  const { start, unit, resetUnit } = fieldDefaults(
    field,
    draft.overrides,
    draft.skin,
  );
  const changed = Object.hasOwn(draft.overrides, field.name);
  const value = changed
    ? fieldValue(field, draft.overrides, draft.skin)
    : start;
  const reset = node.querySelector('[data-reset]');
  reset.hidden = !changed;
  const target =
    field.options?.find(
      /**
       * Match the label shown by the select, including font names.
       * @param {object} option - Select choice.
       * @returns {boolean} Whether this is the original setting.
       */
      (option) => option.value === start,
    )?.label ?? start;
  reset.textContent =
    target === ''
      ? 'Reset to default'
      : 'Reset to ' + target + (resetUnit ? ' ' + resetUnit : '');
  reset.setAttribute('aria-label', reset.textContent + ' for ' + field.label);
  if (field.numeric) {
    const range = node.querySelector('input[type="range"]');
    range.min = Math.min(field.min, value);
    range.max = Math.max(field.max, value);
    range.step = Number.isInteger((value - range.min) / field.step)
      ? field.step
      : 'any';
    range.value = value;
    // Let Forms refresh its progress track without triggering another edit.
    if (source !== range) range.dispatchEvent(new Event('change'));
    range.setAttribute('aria-valuetext', value + (unit ? ' ' + unit : ''));
    if (unit) {
      node.querySelector('[id="' + field.id + '-unit"]').textContent = unit;
      input.setAttribute(
        'aria-describedby',
        field.id + '-unit ' + field.id + '-help',
      );
    }
  } else if (input.options) {
    input.value = value;
    if (input.selectedIndex < 0) input.add(new Option(value, value));
  }
  if (input !== source) input.value = value;
}

/**
 * Connect the live draft to a freshly rendered story.
 * @param {HTMLElement} canvas - Story root.
 * @param {object} globals - Storybook toolbar choices.
 * @param {string} [fixed] - Only skin in an unlayered build.
 * @param {string} [panel] - Group to display for a visual check.
 */
export function initSkinBuilder(canvas, globals, fixed, panel) {
  const root = canvas.querySelector('.js-skin-builder');
  if (!root || root.hasAttribute('data-ready')) return;
  const get = root.querySelector.bind(root);
  const controls = get('[data-skin-builder-controls]');
  if (!controls) {
    root.dataset.ready = '';
    return;
  }
  const doc = root.ownerDocument;
  const preview = get('[data-skin-builder-preview]');
  const name = get('#skin-builder-name');
  const folder = get('#skin-builder-folder');
  const status = get('[data-skin-builder-status]');
  const applied = get('[data-skin-builder-preview-status]');
  const transfer = get('[data-skin-builder-transfer-status]');
  const search = get('[data-skin-search]');
  const group = get('[data-skin-group]');
  const more = get('[data-more-fields]');
  const skin = fixed || parentSkin(globals.skin) || 'air';
  const key =
    'emulsify-skin-builder:' + location.pathname.replace(/[^/]*$/u, '');
  const fields = new Map();
  const advanced = moreFields(skin, globals.colorwayVariation);
  for (const section of mainFields(skin, globals.colorwayVariation))
    for (const field of section.fields) fields.set(field.name, field);
  for (const list of advanced.values())
    for (const field of list) fields.set(field.name, field);

  let draft = { skin, label: '', overrides: {} };
  let painted = {};
  try {
    const saved = memory || JSON.parse(localStorage.getItem(key));
    if (saved) {
      checkValues(saved.skin, saved.overrides);
      draft = saved;
    }
  } catch {
    status.textContent =
      'Could not restore the saved draft. Download a copy to keep your work.';
  }

  /** Save the working copy even before the name is complete. */
  function save() {
    memory = draft;
    try {
      localStorage.setItem(key, JSON.stringify(draft));
    } catch {
      status.textContent =
        'Browser storage is unavailable. Download a copy to keep your work.';
    }
  }

  /** Update the proposed path and report reserved or installed names. */
  function checkName() {
    name.removeAttribute('aria-invalid');
    folder.textContent = 'Enter a name to see its folder.';
    if (!draft.label) return;
    try {
      folder.textContent = 'src/skins/' + skinDownload(draft).name + '/';
    } catch (error) {
      name.setAttribute('aria-invalid', 'true');
      folder.textContent = error.message;
    }
  }

  /**
   * Paint the specimen without replacing open or focused components.
   * @param {HTMLElement} [source] - Field being typed in.
   */
  function refresh(source) {
    const values = previewValues(skin, {
      ...cardSettings(skin, draft.overrides),
      ...draft.overrides,
    });
    // CSS resolves aliases where they are declared. Rebind them here just
    // as a project with the same declarations on :root would resolve them.
    if (values['--space-32']) values['--space-section'] ??= 'var(--space-32)';
    if (skin === 'air' && values['--mo-duration-structural'])
      values['--mo-duration'] ??= 'var(--mo-duration-structural)';
    const body = skin === 'classic' ? '--ff-secondary' : '--ff-body';
    if (values[body]) values['--ff-body-role'] ??= 'var(' + body + ')';
    for (const node of [
      preview,
      ...preview.querySelectorAll('[data-component-colorway]'),
    ]) {
      for (const key of Object.keys(painted)) {
        if (!Object.hasOwn(values, key)) node.style.removeProperty(key);
      }
      for (const [key, value] of Object.entries(values))
        node.style.setProperty(key, value);
    }
    painted = values;
    for (const row of controls.querySelectorAll('[data-setting]')) {
      if (row.querySelector('[aria-invalid="true"]')) continue;
      fill(row, fields.get(row.dataset.setting), draft, source);
    }
    name.value = draft.label;
    checkName();
    get('[data-undo]').hidden = !undo;
    const snapshot = readSkinPreview();
    get('[data-skin-builder-action="clear"]').disabled = !snapshot;
    applied.textContent = snapshot
      ? snapshot.label + ' is available in the Skin toolbar.'
      : '';
    get('[data-install]').hidden = true;
    save();
  }

  /**
   * Keep common overrides when switching from the toolbar or the parent cards.
   * @param {string} parent - New starting skin.
   */
  function changeParent(parent) {
    undo = draft;
    const { dropped, retained } = switchParent(draft.overrides, parent);
    draft = { ...draft, skin: parent, overrides: retained };
    message =
      'Starting from ' +
      tokens.skins[parent].label +
      '. ' +
      (dropped.length
        ? 'Removed ' + dropped.join(', ') + '.'
        : 'Kept all shared changes.');
    save();
    if (parent !== skin) selectSkin(parent);
  }

  /** Show one matching component at a time, including on small screens. */
  function browse() {
    const needle = search.value.trim().toLowerCase();
    const previous = group.value;
    const results = new Map();
    group.replaceChildren();
    for (const [category, list] of advanced) {
      const matches = [];
      for (const field of list) {
        const text = [category, field.name, field.label, field.help].join(' ');
        if (text.toLowerCase().includes(needle)) matches.push(field);
      }
      if (matches.length) {
        group.add(new Option(category, category));
        results.set(category, matches);
      }
    }
    group.disabled = !results.size;
    if (results.has(previous)) group.value = previous;
    get('[data-skin-results]').textContent = results.size
      ? group.value +
        ' · ' +
        (results.get(group.value)?.length ?? 0) +
        ' settings'
      : 'No settings match your search.';
    window.Drupal?.detachBehaviors?.(more, window.drupalSettings, 'unload');
    more.replaceChildren(
      editorFragment(doc, 'settings', {
        fields: results.get(group.value) ?? [],
      }),
    );
    window.Drupal?.attachBehaviors(more);
    for (const row of more.querySelectorAll('[data-setting]'))
      fill(row, fields.get(row.dataset.setting), draft);
  }

  /**
   * Keep invalid input local to the field until corrected.
   * @param {HTMLElement} input - Number, slider, font, role or CSS field.
   * @param {boolean} [reset] - Restore the parent value.
   */
  function edit(input, reset = false) {
    const field = fields.get(input.dataset.edit);
    const row = input.closest('[data-setting]');
    const error = row.querySelector('[data-setting-error]');
    const value = reset ? '' : input.value;
    try {
      if (!reset && input.validity.badInput) throw new Error('Enter a number.');
      const overrides = editField(field, value, skin, draft.overrides);
      checkValues(skin, overrides);
      draft.overrides = overrides;
      for (const control of row.querySelectorAll('[data-edit]'))
        control.removeAttribute('aria-invalid');
      error.textContent = '';
      refresh(reset ? undefined : input);
    } catch (problem) {
      input.setAttribute('aria-invalid', 'true');
      error.textContent = problem.message;
      row.querySelector('[data-reset]').hidden = false;
    }
  }

  /**
   * Write the portable skin or one of the optional design formats.
   * @param {object} file - Validated skin download.
   * @param {string} action - Format button.
   */
  function download(file, action) {
    let type = 'application/json';
    let filename = file.name + '.skin.json';
    let data = JSON.stringify(file, null, 2) + '\n';
    if (action === 'download-css') {
      type = 'text/css';
      filename = file.name + '.css';
      data = skinPreviewCss(file);
    } else if (action === 'download-figma') {
      type = 'application/zip';
      filename = file.name + '.figma.zip';
      const values = {};
      for (const { name, tier } of tokens.reference) {
        if (tier === 'skin' || /^--(space-|content-width)/u.test(name))
          values[name] = draft.overrides[name] ?? initial(name, skin);
      }
      data = exportSkinFigma(values, tokens.reference);
    } else {
      get('[data-filename]').textContent = filename;
      get('[data-commands]').textContent =
        'npm run skin:new -- --from ' +
        filename +
        '\nnpm run skin:use -- ' +
        file.name;
      get('[data-install]').hidden = false;
    }
    downloadStorybookFile(doc, data, filename, type);
    transfer.textContent = 'Downloaded ' + filename + '.';
  }

  /** Require a name and valid controls before sharing changes.
   * @returns {object} Validated file to preview or save.
   */
  function readyFile() {
    if (!name.value.trim()) {
      name.setAttribute('aria-invalid', 'true');
      folder.textContent = 'Enter a skin name.';
    }
    const invalid = controls.querySelector('[aria-invalid="true"]');
    if (invalid) {
      invalid.focus();
      throw new Error('Check the highlighted field before continuing.');
    }
    return skinDownload(draft);
  }

  /** Clear transient inputs when replacing the whole draft. */
  function clearFields() {
    resetFonts();
    for (const input of controls.querySelectorAll('[data-edit][aria-invalid]'))
      input.removeAttribute('aria-invalid');
    for (const error of controls.querySelectorAll('[data-setting-error]'))
      error.textContent = '';
    transfer.textContent = '';
  }

  /**
   * Handle the two preview actions and file transfers separately from edits.
   * @param {MouseEvent} event - Click inside the settings.
   */
  function act({ target }) {
    const reset = target.closest('[data-reset]');
    if (reset) {
      const field = reset
        .closest('[data-setting]')
        .querySelector('[data-edit]');
      edit(field, true);
      field.focus();
      return;
    }
    const parent = target.closest('[data-skin-parent]')?.dataset.skinParent;
    if (parent) {
      if (parent !== skin) changeParent(parent);
      else if (globals.skin !== skin) selectSkin(skin);
      return;
    }
    const action = target.closest('[data-skin-builder-action]')?.dataset
      .skinBuilderAction;
    if (!action) return;
    try {
      if (action === 'undo') {
        draft = undo;
        undo = null;
        save();
        message = 'Restored the previous draft.';
        selectSkin(draft.skin);
      } else if (action === 'reset') {
        if (!window.confirm('Start over and discard your draft?')) return;
        undo = null;
        clearFields();
        draft = { skin, label: '', overrides: {} };
        clearSkinPreview();
        refresh();
        status.textContent = 'Draft reset.';
        name.focus();
      } else if (action === 'apply') {
        applySkinPreview(readyFile());
        applied.textContent = draft.label + ' applied to Storybook.';
        get('[data-skin-builder-action="clear"]').disabled = false;
      } else if (action === 'clear') {
        clearSkinPreview();
        applied.textContent = 'Preview removed.';
        get('[data-skin-builder-action="clear"]').disabled = true;
        get('[data-skin-builder-action="apply"]').focus();
      } else download(readyFile(), action);
    } catch (error) {
      (action === 'apply' ? applied : transfer).textContent = error.message;
    }
  }

  /**
   * Restore an exported file only after validating the entire draft.
   * @param {Event} event - New file selection.
   */
  async function openFile({ target }) {
    const [file] = target.files;
    if (!file) return;
    try {
      const data = validateSkinFile(JSON.parse(await file.text()), context);
      if (fixed && fixed !== data.extends)
        throw new Error('This Storybook only builds from ' + fixed + '.');
      clearFields();
      undo = null;
      draft = {
        skin: data.extends,
        label: data.label,
        overrides: { ...data.tokens, ...data.settings },
      };
      // Keep derived hooks tied to Shadows after a reset or parent change.
      const linked = cardSettings(data.extends, data.tokens);
      for (const [hook, value] of Object.entries(linked)) {
        if (draft.overrides[hook] === value) delete draft.overrides[hook];
      }
      save();
      message = 'Opened ' + file.name + '.';
      if (skin !== data.extends) selectSkin(data.extends);
      else {
        refresh();
        transfer.textContent = message;
        message = '';
      }
    } catch (error) {
      transfer.textContent = 'Could not open this skin. ' + error.message;
    }
    target.value = '';
  }

  if (draft.skin !== skin) changeParent(skin);
  if (message) status.textContent = message;
  message = '';
  const resetFonts = initSkinBuilderFonts(canvas, {
    /** Return an independent copy for the local font controls.
     * @returns {object} Current overrides.
     */
    getSettings() {
      return { overrides: { ...draft.overrides } };
    },
    /**
     * Add reusable stacks without embedding the font files.
     * @param {object} settings - Draft with public font names.
     */
    setSettings(settings) {
      if (settings.overrides['--ff-body'])
        settings.overrides['--ff-primary'] = settings.overrides['--ff-body'];
      draft.overrides = settings.overrides;
      refresh();
    },
  });
  /**
   * Keep the guide on this page when Enter is pressed in a field.
   * @param {Event} event - Editor submission.
   */
  function prevent(event) {
    event.preventDefault();
  }
  /**
   * Update the preview without rebuilding the story or moving focus.
   * @param {Event} event - Field edit.
   */
  function change({ target }) {
    if (target === name) {
      draft.label = name.value;
      checkName();
      get('[data-install]').hidden = true;
      save();
    } else if (target === search) browse();
    else if (target.dataset.edit) edit(target);
  }
  controls.addEventListener('submit', prevent);
  controls.addEventListener('click', act);
  controls.addEventListener('input', change);
  controls.addEventListener(
    'focusout',
    /**
     * Restore a cleared number after the user has finished typing.
     * @param {FocusEvent} event - Field losing focus.
     */
    ({ target }) => {
      if (
        target.matches('input[type=number][data-edit]:not([aria-invalid])') &&
        !target.value
      )
        fill(
          target.closest('[data-setting]'),
          fields.get(target.dataset.edit),
          draft,
        );
    },
  );
  group.addEventListener('change', browse);
  get('[data-skin-builder-file]').addEventListener('change', openFile);
  refresh();
  for (const [key, attr] of Object.entries({
    more: 'more',
    fonts: 'fonts',
    formats: 'exports',
  })) {
    const wrapper = get('[data-skin-builder-' + attr + ']');
    const details = wrapper.matches('details')
      ? wrapper
      : wrapper.querySelector('details');
    if (panel === key) details.open = true;
    if (key === 'more') {
      if (details.open) browse();
      else details.addEventListener('toggle', browse, { once: true });
    }
  }
  root.dataset.ready = '';
}
