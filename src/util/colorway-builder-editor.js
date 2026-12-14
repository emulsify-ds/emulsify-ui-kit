/**
 * @file Renders colorway controls, role previews, and contrast columns.
 */

import { contrastRoles } from './contrast-rules.js';
import {
  colorwayLabel,
  editableColorways,
  colorwayPalette,
  colorwayVariations,
} from './colorway-builder-mappings.js';

/**
 * Add a native option without setting HTML from the builder draft.
 * @param {HTMLSelectElement} select - The target option list.
 * @param {string} value - Option value.
 * @param {string} label - Option label.
 */
function addOption(select, value, label) {
  const option = select.ownerDocument.createElement('option');
  option.value = value;
  option.textContent = label;
  select.add(option);
}

/**
 * Update the colorway picker only when its choices change.
 * @param {HTMLSelectElement} select - The colorway picker.
 * @param {string[]} names - Available colorway names, in order.
 * @param {string} selected - Preferred selection.
 * @param {string} fallback - Default selection if the preference has been removed.
 * @param {object} tokens - Generated Base token data.
 */
function syncColorwayOptions(select, names, selected, fallback, tokens) {
  const current = [];
  for (const option of select.options) current.push(option.value);
  if (current.join(' ') !== names.join(' ')) {
    select.replaceChildren();
    for (const name of names)
      addOption(select, name, colorwayLabel(name, tokens));
  }
  select.value = names.includes(selected) ? selected : fallback;
}

/**
 * Inherit edited palette steps through the specimen and computed contrast probes.
 * @param {HTMLElement} scope - A specimen or contrast probe wrapper.
 * @param {object} roleValues - Complete light and dark role declarations.
 * @param {string} variation - Active variation.
 */
export function paintColorway(scope, roleValues, variation) {
  const inverse = variation === 'light' ? 'dark' : 'light';
  scope.style.setProperty('--clr-scheme', variation);
  scope.style.setProperty('--clr-inverse-scheme', inverse);
  for (const [role, value] of Object.entries(roleValues[variation])) {
    scope.style.setProperty(`--clr-${role}`, value);
  }
  for (const [role, value] of Object.entries(roleValues[inverse])) {
    scope.style.setProperty(`--clr-inverse-${role}`, value);
  }
}

/**
 * Keep contrast columns aligned with the colorway list, preserving row labels.
 * @param {HTMLElement} root - Colorway Builder root.
 * @param {object} resolved - Ordered colorway names and complete role declarations.
 * @param {string[]} resolved.colorways - Colorway names, in order.
 * @param {object} resolved.roleValues - Light and dark CSS roles by colorway.
 * @param {object} tokens - Generated Base token data.
 */
export function syncColorwayContrast(root, { colorways, roleValues }, tokens) {
  const container = root.querySelector('[data-colorway-builder-probes]');
  const header = root.querySelector('[data-colorway-builder-matrix-header]');
  const { ownerDocument } = root;
  const order = colorways.join(' ');
  if (container.dataset.colorwayNames !== order) {
    const rows = root.querySelectorAll('[data-colorway-builder-matrix-row]');
    container.replaceChildren();
    for (const cell of header.querySelectorAll('th:not(:first-child)'))
      cell.remove();
    for (const cell of root.querySelectorAll('[data-colorway-builder-result]'))
      cell.remove();
    for (const colorway of colorways) {
      for (const variation of colorwayVariations) {
        const probe = ownerDocument.createElement('div');
        probe.dataset.colorwayBuilderProbeScheme = `${colorway} ${variation}`;
        for (const role of contrastRoles) {
          const sample = ownerDocument.createElement('span');
          sample.dataset.colorwayBuilderProbe = role;
          sample.style.color = `var(--clr-${role})`;
          probe.append(sample);
        }
        container.append(probe);

        const heading = ownerDocument.createElement('th');
        heading.scope = 'col';
        const label = colorwayLabel(colorway, tokens);
        heading.textContent = `${label} ${colorwayLabel(variation)}`;
        header.append(heading);
        for (const row of rows) {
          const cell = row.insertCell();
          cell.dataset.colorwayBuilderResult = '';
          cell.textContent = '—';
        }
      }
    }
    container.dataset.colorwayNames = order;
  }

  for (const probe of container.children) {
    const [colorway, variation] =
      probe.dataset.colorwayBuilderProbeScheme.split(' ');
    paintColorway(probe, roleValues[colorway], variation);
  }
}

/**
 * Bind the colorway editor to the builder's draft.
 * @param {HTMLElement} root - Colorway Builder root.
 * @param {object} tokens - Generated Base token data.
 * @param {Function} getSettings - Read a detached draft.
 * @param {Function} setSettings - Validate and replace the builder draft.
 * @param {Function} renderPreview - Refresh the specimen without changing the draft.
 * @returns {Function} Refresh the controls after a draft change.
 */
export function initColorwayEditor(
  root,
  tokens,
  getSettings,
  setSettings,
  renderPreview,
) {
  const editor = root.querySelector('[data-colorway-builder-mappings]');
  const colorway = editor.querySelector(
    '[data-colorway-builder-edit-colorway]',
  );
  const variation = editor.querySelector(
    '[data-colorway-builder-edit-variation]',
  );
  const role = editor.querySelector('[data-colorway-builder-edit-role]');
  const palette = editor.querySelector('[data-colorway-builder-edit-palette]');
  const name = editor.querySelector('[data-colorway-builder-section-name]');
  const status = editor.querySelector('[data-colorway-builder-section-status]');
  const preview = root.querySelector('#colorway-builder-colorway');
  const previewVariation = root.querySelector('#colorway-builder-variation');
  variation.value = previewVariation.value;
  let selected = colorway.value;

  for (const colorRole of Object.keys(
    tokens.colorwayRoleValues[tokens.defaultColorway].light,
  )) {
    addOption(role, colorRole, colorwayLabel(colorRole));
  }
  role.selectedIndex = -1;
  addOption(palette, '', 'Source Mapping');
  for (const step of colorwayPalette(tokens)) {
    addOption(palette, step, colorwayLabel(step.slice(6)));
  }

  /** Reflect the current draft without resetting the selected role. */
  function sync() {
    const entries = editableColorways(getSettings(), tokens);
    const names = [];
    let inheritedDefault;
    for (const entry of entries) {
      names.push(entry.name);
      if (entry.source === tokens.defaultColorway)
        inheritedDefault ??= entry.name;
    }
    const fallback = names.includes(tokens.defaultColorway)
      ? tokens.defaultColorway
      : (inheritedDefault ?? names[0]);
    syncColorwayOptions(colorway, names, selected, fallback, tokens);
    selected = colorway.value;
    syncColorwayOptions(preview, names, selected, fallback, tokens);
    previewVariation.value = variation.value;
    const entry = entries[colorway.selectedIndex];
    // Start on a saved remap, then keep the reader's choice across edits.
    if (role.selectedIndex < 0) {
      const [firstEdit] = Object.keys(entry[variation.value] ?? {});
      role.value = firstEdit ?? role.options[0].value;
    }
    const source =
      tokens.colorwayRoleValues[entry.source][variation.value][role.value];
    const sourceColor = /^var\(--pal-([a-z0-9-]+)\)$/u.exec(source)?.[1];
    palette.options[0].textContent = `Source Mapping (${sourceColor ? colorwayLabel(sourceColor) : source})`;
    palette.value = entry[variation.value]?.[role.value] ?? '';
  }

  /** Apply a palette remap or restore the role's installed value. */
  function remapRole() {
    const next = getSettings();
    next.colorways = editableColorways(next, tokens);
    const entry = next.colorways[colorway.selectedIndex];
    const roles = (entry[variation.value] ??= {});
    if (palette.value) roles[role.value] = palette.value;
    else delete roles[role.value];
    setSettings(next);
    status.textContent = `${colorway.options[colorway.selectedIndex].text} ${colorwayLabel(variation.value)} ${colorwayLabel(role.value)} now uses ${palette.options[palette.selectedIndex].text}.`;
  }

  /**
   * Change the roster only after validating the entire draft.
   * @param {MouseEvent} event - Activation inside the section editor.
   */
  function changeColorway(event) {
    const action = event.target.closest('button[data-colorway-action]')?.dataset
      .colorwayAction;
    if (!action) return;
    const next = getSettings();
    const entries = editableColorways(next, tokens);
    const index = colorway.selectedIndex;
    const previous = entries[index].name;
    const proposed = name.value.trim();
    try {
      switch (action) {
        case 'create':
          entries.push({ name: proposed, source: tokens.defaultColorway });
          break;
        case 'copy':
          entries.push({ ...structuredClone(entries[index]), name: proposed });
          break;
        case 'rename':
          entries[index].name = proposed;
          break;
        case 'remove':
          entries.splice(index, 1);
          break;
        default:
          return;
      }
      next.colorways = entries;
      selected =
        action === 'remove'
          ? entries[Math.min(index, entries.length - 1)]?.name
          : proposed;
      setSettings(next);
    } catch (error) {
      selected = previous;
      if (action !== 'remove') name.setAttribute('aria-invalid', 'true');
      status.textContent = error.message;
      return;
    }
    name.value = '';
    name.removeAttribute('aria-invalid');
    const messages = {
      create: `Created ${colorwayLabel(proposed)} from the installed default.`,
      copy: `Copied both variations of ${colorwayLabel(previous, tokens)} to ${colorwayLabel(proposed)}.`,
      rename: `Renamed ${colorwayLabel(previous)} to ${colorwayLabel(proposed)}.`,
      remove: `Removed ${colorwayLabel(previous)}.`,
    };
    status.textContent = messages[action];
  }

  /**
   * Keep both sets of colorway controls on the same specimen and variation.
   * @param {Event} event - Change in either panel.
   */
  function selectColorway({ target }) {
    selected = target === preview ? preview.value : colorway.value;
    if (target === previewVariation) variation.value = previewVariation.value;
    sync();
    status.textContent = '';
    renderPreview();
  }

  for (const control of [colorway, variation, preview, previewVariation])
    control.addEventListener('change', selectColorway);
  role.addEventListener('change', sync);
  palette.addEventListener('change', remapRole);
  editor.addEventListener('click', changeColorway);
  return sync;
}
