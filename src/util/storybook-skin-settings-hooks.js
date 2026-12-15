/**
 * @file Edits documented skin and component hooks in the Skin Settings tool.
 */

import { editorFragment, editorHelp } from './storybook-editor-controls.js';
import index from '../components/components.json' with { type: 'json' };
import tokens from '../base/tokens/tokens.json' with { type: 'json' };

const components = [...index.components, ...index.layouts];
const componentsByName = new Map();
for (const entry of components) componentsByName.set(entry.name, entry);
const panels = new WeakMap();
const radiusHints = new Map();
for (const { name, tier, description } of tokens.reference) {
  if (tier === 'hook' && name.endsWith('-radius'))
    radiusHints.set(name, description);
}

/**
 * Locate a component story by its source path, or a story that includes it.
 * @param {object} component - Component index entry.
 * @param {Map<string,string>} stories - Story IDs by import path.
 * @returns {string|undefined} A story ID suitable for navigation.
 */
function componentStory(component, stories) {
  const paths = [component];
  for (const dependent of components) {
    if (dependent.includes?.includes(component.name)) paths.push(dependent);
  }
  for (const { name, path } of paths) {
    const id = stories.get(`./${path}/${name}.stories.js`);
    if (id) return id;
  }
  return undefined;
}

/**
 * Initializes and returns a refresh callback for the hook panel.
 * @param {HTMLElement} panel - Hook controls in Storybook.
 * @param {object} builder - The draft settings controller.
 * @returns {Function} Refresh the visible input values from the draft.
 */
export function initSkinSettingsHooks(panel, builder) {
  if (panels.has(panel)) return panels.get(panel);
  const document = panel.ownerDocument;
  const component = panel.querySelector('[data-hook-component]');
  const search = panel.querySelector('[data-hook-search]');
  const fields = panel.querySelector('[data-hook-fields]');
  const status = panel.querySelector('[data-hook-status]');
  const link = panel.querySelector('[data-hook-story]');
  const stories = new Map();

  /**
   * Populate a select while preserving its current option when possible.
   * @param {HTMLSelectElement} select - Select to update.
   * @param {Array} options - Option values and labels.
   */
  function setOptions(select, options) {
    const current = select.value;
    select.replaceChildren();
    for (const [value, label] of options) {
      select.append(
        new document.defaultView.Option(label, value, false, value === current),
      );
    }
  }

  /** Find the selected component in the current Storybook. */
  function updateLink() {
    const entry = componentsByName.get(component.value);
    const id = entry && componentStory(entry, stories);
    link.hidden = !id;
    if (id) {
      const { skin } = builder.getSettings();
      link.href = `./?path=/story/${id}&globals=skin:${skin}`;
      link.textContent = `View ${entry.title} in Storybook`;
    } else {
      link.removeAttribute('href');
    }
  }

  /**
   * Reads the named hooks for the currently chosen skin package.
   * @returns {Array} Skin hook names, defaults, and descriptions.
   */
  function skinHooks() {
    const { skin } = builder.getSettings();
    const hooks = [];
    for (const hook of tokens.skins?.[skin]?.hooks ?? []) {
      hooks.push(typeof hook === 'string' ? { name: hook } : hook);
    }
    return hooks;
  }

  /**
   * Returns the current component or skin group and its documented controls.
   * @returns {object} Group label and hooks.
   */
  function selectedGroup() {
    if (component.value === ':skin') {
      const { skin } = builder.getSettings();
      return { title: tokens.skins[skin]?.label ?? skin, hooks: skinHooks() };
    }
    const entry = componentsByName.get(component.value);
    const hooks = [];
    for (const [name, fallback] of Object.entries(
      entry?.styling?.customProperties ?? {},
    )) {
      hooks.push({
        name,
        default: fallback,
        layer: entry.styling.customPropertyLayers[name],
        description: radiusHints.get(name),
      });
    }
    return { title: entry?.title ?? '', hooks };
  }

  /** Reuse matching controls so filtering never discards a focused edit. */
  function renderFields() {
    const group = selectedGroup();
    const query = search.value.trim().toLowerCase();
    const saved = builder.getSettings().overrides;
    const matches = new Map();
    const wholeGroup = group.title.toLowerCase().includes(query);
    for (const hook of group.hooks) {
      if (wholeGroup || hook.name.includes(query)) matches.set(hook.name, hook);
    }
    const previous = new Map();
    // Remove stale fields before indexing the controls shared by both groups.
    for (const field of [...fields.children]) {
      const name = field.querySelector('[data-hook-name]').dataset.hookName;
      if (matches.has(name)) previous.set(name, field);
      else field.remove();
    }
    let count = 0;
    for (const {
      name,
      default: fallback,
      layer = 'skin',
      description,
    } of matches.values()) {
      const help = [
        layer,
        fallback && `Default: ${[fallback].flat().join(' or ')}`,
        description,
      ]
        .filter(Boolean)
        .join(' · ');
      let field = previous.get(name);
      if (!field) {
        field = editorFragment(document, 'hook', {
          field: { id: `skin-settings-edit-${name.slice(2)}`, name, help },
        }).firstElementChild;
        fields.insertBefore(field, fields.children[count] ?? null);
      }
      const input = field.querySelector('[data-hook-name]');
      if (input !== document.activeElement) {
        input.value = saved[name] ?? '';
        input.removeAttribute('aria-invalid');
      }
      const hint = editorHelp(input, `skin-settings-hook-${name.slice(2)}`);
      if (hint.textContent.trim() !== help) hint.textContent = help;
      count += 1;
    }
    status.textContent = count
      ? `${count} ${count === 1 ? 'hook' : 'hooks'} for ${group.title}.`
      : 'No matching hooks.';
    updateLink();
  }

  /** Shows the matching skin and component hook groups. */
  function refresh() {
    const query = search.value.trim().toLowerCase();
    const options = [];
    const { skin } = builder.getSettings();
    const skinLabel = tokens.skins?.[skin]?.label ?? skin;
    for (const { name } of skinHooks()) {
      if (name.includes(query) || skinLabel.toLowerCase().includes(query)) {
        options.push([':skin', `${skinLabel} Skin`]);
        break;
      }
    }
    for (const { name, title, styling } of components) {
      const hooks = Object.keys(styling?.customProperties ?? {});
      if (
        hooks.length &&
        (title.toLowerCase().includes(query) || hooks.join(' ').includes(query))
      ) {
        options.push([name, title]);
      }
    }
    setOptions(component, options);
    renderFields();
  }

  /**
   * Saves one override without rebuilding the control being edited.
   * @param {Event} event - Change from a hook input.
   */
  function save(event) {
    const { target } = event;
    const { hookName } = target.dataset;
    if (!hookName) return;
    const settings = builder.getSettings();
    const { overrides: values } = settings;
    const value = target.value.trim();
    if (value) values[hookName] = value;
    else delete values[hookName];
    try {
      builder.setSettings(settings);
      target.removeAttribute('aria-invalid');
      status.textContent = value
        ? `${hookName} set to ${value}.`
        : `${hookName} restored to its default.`;
    } catch (error) {
      target.setAttribute('aria-invalid', 'true');
      status.textContent = error.message;
    }
  }

  search.addEventListener('input', refresh);
  component.addEventListener('change', renderFields);
  fields.addEventListener('change', save);

  /** Load current story URLs from the Storybook index. */
  async function loadStories() {
    try {
      const response = await document.defaultView.fetch('./index.json');
      const data = await response.json();
      for (const { id, importPath, type } of Object.values(data.entries)) {
        if (
          type === 'story' &&
          /^[a-z0-9-]+$/u.test(id) &&
          !stories.has(importPath)
        ) {
          stories.set(importPath, id);
        }
      }
      updateLink();
    } catch {
      // Leave the link hidden if the host does not publish the index.
    }
  }
  loadStories();
  panels.set(panel, refresh);
  refresh();
  return refresh;
}
