/**
 * @file Renders section theme controls, role previews, and contrast columns.
 */

import { contrastRoles } from './contrast-rules.js';
import {
  editableSectionThemes,
  sectionThemePalette,
  themeVariations,
} from './theme-builder-section-themes.js';

/**
 * Produce a readable label for a theme slug, role, or palette step.
 * @param {string} slug - A hyphenated token name.
 * @returns {string} Label in title case.
 */
function title(slug) {
  const words = [];
  for (const word of slug.split('-')) {
    words.push(word.charAt(0).toUpperCase() + word.slice(1));
  }
  return words.join(' ');
}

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
 * Update the theme picker only when its choices change.
 * @param {HTMLSelectElement} select - The section theme picker.
 * @param {string[]} names - Available theme names, in order.
 * @param {string} selected - Preferred selection.
 * @param {string} fallback - Default selection if the preference has been removed.
 * @param {object} tokens - Generated Base token data.
 */
export function syncSectionThemeOptions(
  select,
  names,
  selected,
  fallback,
  tokens,
) {
  const current = [];
  for (const option of select.options) current.push(option.value);
  if (current.join(' ') !== names.join(' ')) {
    select.replaceChildren();
    for (const name of names)
      addOption(select, name, tokens.colorways[name]?.label ?? title(name));
  }
  select.value = names.includes(selected) ? selected : fallback;
}

/**
 * Inherit edited palette steps through the specimen and computed contrast probes.
 * @param {HTMLElement} scope - A specimen or contrast probe wrapper.
 * @param {object} roleValues - Complete light and dark role declarations.
 * @param {string} variation - Active variation.
 */
export function paintSectionTheme(scope, roleValues, variation) {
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
 * Keep contrast columns aligned with the theme list, preserving row labels.
 * @param {HTMLElement} root - Theme Builder root.
 * @param {object} resolved - Ordered theme names and complete role declarations.
 * @param {string[]} resolved.themes - Theme names, in order.
 * @param {object} resolved.roleValues - Light and dark CSS roles by theme.
 * @param {object} tokens - Generated Base token data.
 */
export function syncSectionThemeContrast(root, { themes, roleValues }, tokens) {
  const container = root.querySelector('[data-theme-builder-probes]');
  const header = root.querySelector('[data-theme-builder-matrix-header]');
  const { ownerDocument } = root;
  const order = themes.join(' ');
  if (container.dataset.themeNames !== order) {
    const rows = root.querySelectorAll('[data-theme-builder-matrix-row]');
    container.replaceChildren();
    for (const cell of header.querySelectorAll('th:not(:first-child)'))
      cell.remove();
    for (const cell of root.querySelectorAll('[data-theme-builder-result]'))
      cell.remove();
    for (const theme of themes) {
      for (const variation of themeVariations) {
        const probe = ownerDocument.createElement('div');
        probe.dataset.themeBuilderProbeScheme = '';
        probe.dataset.componentTheme = `${theme} ${variation}`;
        for (const role of contrastRoles) {
          const sample = ownerDocument.createElement('span');
          sample.dataset.themeBuilderProbe = role;
          sample.style.color = `var(--clr-${role})`;
          probe.append(sample);
        }
        container.append(probe);

        const heading = ownerDocument.createElement('th');
        heading.scope = 'col';
        const label = tokens.colorways[theme]?.label ?? title(theme);
        heading.textContent = `${label} ${title(variation)}`;
        header.append(heading);
        for (const row of rows) {
          const cell = row.insertCell();
          cell.dataset.themeBuilderResult = '';
          cell.textContent = '—';
        }
      }
    }
    container.dataset.themeNames = order;
  }

  for (const probe of container.children) {
    const [theme, variation] = probe.dataset.componentTheme.split(' ');
    paintSectionTheme(probe, roleValues[theme], variation);
  }
}

/**
 * Bind the section theme editor to the builder's draft.
 * @param {HTMLElement} root - Theme Builder root.
 * @param {object} tokens - Generated Base token data.
 * @param {Function} getSettings - Read a detached draft.
 * @param {Function} setSettings - Validate and replace the builder draft.
 * @returns {Function} Refresh the controls after a draft change.
 */
export function initSectionThemeEditor(root, tokens, getSettings, setSettings) {
  const editor = root.querySelector('[data-theme-builder-section-themes]');
  const theme = editor.querySelector('[data-theme-builder-edit-theme]');
  const variation = editor.querySelector('[data-theme-builder-edit-variation]');
  const role = editor.querySelector('[data-theme-builder-edit-role]');
  const palette = editor.querySelector('[data-theme-builder-edit-palette]');
  const name = editor.querySelector('[data-theme-builder-section-name]');
  const status = editor.querySelector('[data-theme-builder-section-status]');
  let selected = theme.value;

  for (const colorRole of Object.keys(
    tokens.colorwayRoleValues[tokens.defaultColorway].light,
  )) {
    addOption(role, colorRole, title(colorRole));
  }
  addOption(palette, '', 'Source Mapping');
  for (const step of sectionThemePalette(tokens)) {
    addOption(palette, step, title(step.slice(6)));
  }

  /** Reflect the current draft without resetting the selected role. */
  function sync() {
    const entries = editableSectionThemes(getSettings(), tokens);
    const names = [];
    for (const entry of entries) names.push(entry.name);
    const fallback = names.includes(tokens.defaultColorway)
      ? tokens.defaultColorway
      : names[0];
    syncSectionThemeOptions(theme, names, selected, fallback, tokens);
    selected = theme.value;
    const entry = entries[theme.selectedIndex];
    const source =
      tokens.colorwayRoleValues[entry.source][variation.value][role.value];
    const sourceColor = /^var\(--pal-([a-z0-9-]+)\)$/u.exec(source)?.[1];
    palette.options[0].textContent = `Source Mapping (${sourceColor ? title(sourceColor) : source})`;
    palette.value = entry[variation.value]?.[role.value] ?? '';
  }

  /** Apply a palette remap or restore the role's installed value. */
  function remapRole() {
    const next = getSettings();
    next.sectionThemes = editableSectionThemes(next, tokens);
    const entry = next.sectionThemes[theme.selectedIndex];
    const roles = (entry[variation.value] ??= {});
    if (palette.value) roles[role.value] = palette.value;
    else delete roles[role.value];
    setSettings(next);
    status.textContent = `${theme.options[theme.selectedIndex].text} ${title(variation.value)} ${title(role.value)} now uses ${palette.options[palette.selectedIndex].text}.`;
  }

  /**
   * Change the selected section theme and its scoped hooks together.
   * @param {MouseEvent} event - Activation inside the section editor.
   */
  function changeTheme(event) {
    const action = event.target.closest('button[data-section-theme-action]')
      ?.dataset.sectionThemeAction;
    if (!action) return;
    const next = getSettings();
    const entries = editableSectionThemes(next, tokens);
    const index = theme.selectedIndex;
    const previous = entries[index].name;
    const proposed = name.value.trim();
    const scoped = next.hooks?.themes;
    try {
      switch (action) {
        case 'add':
          entries.push({ ...entries[index], name: proposed });
          break;
        case 'rename':
          entries[index].name = proposed;
          if (
            scoped &&
            previous !== proposed &&
            Object.hasOwn(scoped, previous)
          ) {
            scoped[proposed] = scoped[previous];
            delete scoped[previous];
          }
          break;
        case 'remove':
          entries.splice(index, 1);
          if (scoped) delete scoped[previous];
          break;
        default:
          return;
      }
      next.sectionThemes = entries;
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
      add: `Added ${title(proposed)}.`,
      rename: `Renamed ${title(previous)} to ${title(proposed)}.`,
      remove: `Removed ${title(previous)}.`,
    };
    status.textContent = messages[action];
  }

  /** Move the editor's selection without changing the draft. */
  function selectTheme() {
    selected = theme.value;
    sync();
  }

  theme.addEventListener('change', selectTheme);
  variation.addEventListener('change', sync);
  role.addEventListener('change', sync);
  palette.addEventListener('change', remapRole);
  editor.addEventListener('click', changeTheme);
  return sync;
}
