/**
 * @file Create one independent Container Colorway and preview its two variations.
 */

import tokens from '../base/tokens/tokens.json' with { type: 'json' };
import { contrastRatio, parseColor, toHex } from './color.js';
import { contrastPairs } from './contrast-rules.js';
import {
  colorwayLabel,
  createColorway,
  defaultSeeds,
  isColorwayName,
  roleRamps,
} from './colorway-recipe.js';
import {
  applyPreview,
  clearPreview,
  readPreview,
} from './storybook-colorway-preview.js';
import { roleProperties } from './colorway-preview.js';
import {
  exportDraft,
  importDraft,
} from './storybook-colorway-builder-transfer.js';

const variations = ['light', 'dark'];
const families = Object.keys(defaultSeeds);
const help = {
  primary: 'Links, focus rings and borders.',
  secondary: 'Secondary accents and controls.',
  accent: 'Badges and signal text.',
  neutral: 'Text, layers and form fields.',
  support: 'Highlights and deep surfaces.',
};
const palette = {};
for (const { name, tier, value } of tokens.reference) {
  if (tier === 'palette') palette[name] = value;
}

/**
 * Provide all editor fields through the kit's shared Twig controls.
 * @returns {object} Seed, role, step and matrix labels.
 */
export function colorwayBuilderContext() {
  const { ramps } = createColorway({ name: 'preview', palette });
  const seeds = [];
  for (const family of families)
    seeds.push({
      family,
      label: colorwayLabel(family),
      help: help[family],
      value: defaultSeeds[family],
    });
  const roles = [];
  for (const [value, family] of Object.entries(roleRamps))
    roles.push({
      value,
      label: colorwayLabel(value) + ' · ' + colorwayLabel(family),
    });
  const steps = [{ value: '', label: 'Automatic' }];
  for (const value of Object.keys(ramps.primary))
    steps.push({ value, label: value });
  const pairs = [];
  for (const [ink, surface, , mode] of contrastPairs) {
    const qualifier = mode ? colorwayLabel(mode) + ' ' : '';
    pairs.push(
      qualifier + colorwayLabel(ink) + ' on ' + colorwayLabel(surface),
    );
  }
  return { variations, seeds, roles, steps, pairs };
}

/**
 * Check the raw draft values before allowing a preview or download.
 * @param {HTMLInputElement} field - Input that owns the issue.
 * @param {string} message - Empty to clear the issue.
 */
function validate(field, message) {
  field.setCustomValidity(message);
  if (message) field.setAttribute('aria-invalid', 'true');
  else field.removeAttribute('aria-invalid');
}

/**
 * Use the actual recipe colors even under forced colors.
 * @param {Element} root - Builder in this Canvas.
 * @param {object} draft - Current recipe result.
 */
function paint(root, draft) {
  const { roles, adjustments } = draft;
  for (const variation of variations) {
    const specimen = root.querySelector(
      '[data-colorway-builder-specimen="' + variation + '"]',
    );
    const scope = specimen.closest('[data-component-colorway]');
    for (const [property, value] of Object.entries(
      roleProperties(roles, variation),
    ))
      scope.style.setProperty(property, value);
  }
  const rows = root.querySelectorAll('[data-colorway-builder-matrix-row]');
  for (const [
    index,
    [ink, surface, minimum, mode],
  ] of contrastPairs.entries()) {
    const cells = rows[index].querySelectorAll(
      '[data-colorway-builder-result]',
    );
    for (const [column, variation] of variations.entries()) {
      const ratio = contrastRatio(
        roles[mode ?? variation][ink],
        roles[variation][surface],
      );
      cells[column].textContent =
        ratio.toFixed(2) + ':1' + (ratio >= minimum ? '' : ' · Fail');
    }
  }
  const list = root.querySelector('[data-adjustments]');
  list.hidden = !adjustments.length;
  list.replaceChildren();
  for (const { variation, role, from, to } of adjustments) {
    const item = root.ownerDocument.createElement('li');
    item.textContent = `${colorwayLabel(variation)} ${colorwayLabel(role)} adjusted from ${from} to ${to}.`;
    list.append(item);
  }
}

/**
 * Connect one live guide. Percy and accessibility fixtures never overwrite a saved draft.
 * @param {Element} canvas - Current Storybook canvas.
 * @param {object} options - Optional fixture arguments.
 * @param {string} [options.draft] - Use sample settings instead of local storage.
 * @param {string} [options.panel] - Disclosure to open for a snapshot.
 */
export function initColorwayBuilder(canvas, { draft: fixture, panel } = {}) {
  const root = canvas.querySelector('.js-colorway-builder');
  if (!root || root.hasAttribute('data-ready')) return;
  const view = root.ownerDocument.defaultView;
  const get = root.querySelector.bind(root);
  const name = get('#colorway-builder-name');
  const label = get('#colorway-builder-label');
  const role = get('#colorway-builder-role');
  const fields = {};
  for (const family of families)
    fields[family] = {
      text: get(`[data-seed="${family}"]`),
      picker: get(`[data-picker="${family}"]`),
      note: get(`[data-seed-note="${family}"]`),
    };
  const status = get('[data-colorway-builder-draft-status]');
  const preview = get('[data-colorway-builder-preview-status]');
  const transfer = get('[data-colorway-builder-transfer-status]');
  const file = get('[data-colorway-builder-file]');
  const directory = view.location.pathname.replace(/[^/]*$/u, '');
  const key = 'emulsify:colorway-builder:' + directory;
  let overrides;
  let draft;
  let valid;

  /** Show each variation's selected step, the requested override and the resulting color. */
  function updateSteps() {
    const family = roleRamps[role.value];
    const notes = [];
    for (const mode of variations) {
      const field = get(`[data-step="${mode}"]`);
      field.value = overrides[mode]?.[role.value] ?? '';
      for (const option of field.options) {
        if (option.value)
          option.textContent =
            option.value + ' · ' + draft.ramps[family][option.value];
      }
      const actual = draft.steps[mode][role.value];
      const changed = field.value && field.value !== String(actual);
      notes.push(
        colorwayLabel(mode) +
          (changed ? ' adjusted to ' : ' uses ') +
          actual +
          ' (' +
          draft.roles[mode][role.value] +
          ').',
      );
    }
    get('[data-tuning-note]').textContent = notes.join(' ');
  }

  /** Keep edits separate from the applied snapshot.
   * @param {boolean} [save] - Save changes made by the user.
   */
  function refresh(save = true) {
    const slug = name.value;
    let error = '';
    if (!isColorwayName(slug))
      error =
        'Choose a non-reserved name with lowercase letters, numbers and hyphens. Start with a letter.';
    else if (Object.hasOwn(tokens.colorways, slug))
      error = 'That colorway is already installed. Choose a new name.';
    validate(name, error);
    label.textContent = !slug
      ? 'Use lowercase letters, numbers and hyphens. Start with a letter.'
      : error || 'Toolbar label · ' + colorwayLabel(slug);
    get('[data-filename]').textContent = error
      ? 'your-name.tokens.json'
      : slug + '.tokens.json';
    const seeds = {};
    for (const family of families) {
      const field = fields[family].text;
      try {
        seeds[family] = toHex(parseColor(field.value));
        fields[family].picker.value = seeds[family];
        validate(field, '');
      } catch {
        validate(field, 'Enter a color such as #007fb6.');
        seeds[family] = fields[family].picker.value;
      }
    }
    draft = createColorway({
      name: error ? 'preview' : slug,
      seeds,
      overrides,
      palette,
    });
    let colorsValid = true;
    for (const [family, { text, note }] of Object.entries(fields)) {
      let count = 0;
      for (const change of draft.adjustments)
        if (change.family === family) count += 1;
      const message =
        text.validationMessage ||
        (count
          ? `Adjusted ${count} ${count === 1 ? 'step' : 'steps'} for contrast.`
          : 'Pass');
      if (note.textContent !== message) note.textContent = message;
      if (!text.validity.valid) colorsValid = false;
    }
    valid = !error && colorsValid;
    paint(root, draft);
    updateSteps();
    if (save && !fixture && colorsValid) {
      try {
        view.localStorage.setItem(
          key,
          JSON.stringify({ version: 2, name: slug, seeds, overrides }),
        );
      } catch {
        status.textContent =
          'Your browser could not save this draft. Download it before leaving.';
      }
    }
  }

  /** Load an imported or saved draft without affecting the applied colorway.
   * @param {object} [settings] - Name, seeds, step overrides and optional import notice.
   * @param {boolean} [save] - Only write on an explicit edit.
   */
  function load(settings = {}, save = true) {
    const {
      name: slug = '',
      seeds = defaultSeeds,
      overrides: changes = {},
      notice = '',
    } = settings;
    name.value = slug;
    overrides = changes;
    for (const family of families) fields[family].text.value = seeds[family];
    status.textContent = notice;
    refresh(save);
  }

  const controls = get('[data-colorway-builder-controls]');
  controls.addEventListener(
    'submit',
    /** Stop native submission.
     * @param {Event} event - Editor submit event.
     */ (event) => {
      event.preventDefault();
    },
  );
  controls.addEventListener(
    'input',
    /** Update the edited seed or role.
     * @param {Event} event - Change within the editor.
     */ (event) => {
      const { target } = event;
      const { picker: family, step: mode } = target.dataset;
      if (family) fields[family].text.value = target.value;
      if (mode) {
        overrides[mode] ??= {};
        if (target.value) overrides[mode][role.value] = target.value;
        else delete overrides[mode][role.value];
      }
      transfer.textContent = '';
      refresh();
    },
  );
  file.addEventListener(
    'change',
    /** Accept the same file again after a reset. */ async () => {
      const selected = file.files[0];
      if (!selected) return;
      try {
        const imported = importDraft(await selected.text());
        load(imported);
        status.textContent =
          'Opened ' + selected.name + '. ' + (imported.notice || '');
      } catch (error) {
        status.textContent = 'Could not open this colorway. ' + error.message;
      } finally {
        file.value = '';
      }
    },
  );
  root.addEventListener(
    'click',
    /** Route actions through their own status regions.
     * @param {MouseEvent} event - Activated builder control.
     */ (event) => {
      const action = event.target.closest('[data-colorway-builder-action]')
        ?.dataset.colorwayBuilderAction;
      if (!action) return;
      const feedback = action.startsWith('download-') ? transfer : preview;
      try {
        if (action === 'reset') {
          if (!view.confirm('Discard your draft and start over?')) return;
          load();
          name.focus();
          status.textContent = 'Draft reset.';
        } else if (action === 'clear') {
          clearPreview();
          preview.textContent = 'Preview removed. Your draft is saved.';
        } else if (!valid) {
          const invalid = get('[data-colorway-builder-controls] input:invalid');
          feedback.textContent = invalid.validationMessage;
          invalid.focus();
        } else if (action === 'apply') {
          applyPreview({ name: draft.name, roles: draft.roles });
          preview.textContent = draft.label + ' applied to this tab.';
        } else {
          const filename = exportDraft(draft, action.slice('download-'.length));
          transfer.textContent = 'Downloaded ' + filename + '.';
        }
      } catch (error) {
        feedback.textContent = error.message;
      }
    },
  );

  if (fixture) {
    load(
      fixture === 'custom'
        ? { name: 'orchard', seeds: { ...defaultSeeds, primary: '#42743f' } }
        : {},
    );
    if (['tuning', 'contrast', 'exports'].includes(panel)) {
      const group = get('[data-colorway-builder-' + panel + ']');
      const details =
        group.closest('details') ?? group.querySelector('details');
      details.open = true;
    }
  } else {
    try {
      const saved =
        view.localStorage.getItem(key) ??
        view.localStorage.getItem('emulsify:theme-builder:' + directory);
      load(saved ? importDraft(saved) : {}, false);
    } catch (error) {
      load({ notice: 'Could not restore your draft. ' + error.message }, false);
    }
    const active = readPreview();
    if (active)
      preview.textContent =
        colorwayLabel(active.name) + ' applied to this tab.';
  }
  root.dataset.ready = '';
}
