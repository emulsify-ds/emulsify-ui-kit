/**
 * @file Edits documented skin and component hooks in the Skin Settings tool.
 */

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

  /** Render the matching fields and their documented fallback and layer. */
  function renderFields() {
    const group = selectedGroup();
    const query = search.value.trim().toLowerCase();
    const saved = builder.getSettings().overrides;
    const edits = [];
    for (const {
      name,
      default: fallback,
      layer = 'skin',
      description,
    } of group.hooks) {
      if (!group.title.toLowerCase().includes(query) && !name.includes(query))
        continue;
      const label = document.createElement('label');
      const input = document.createElement('input');
      const details = document.createElement('span');
      const id = `skin-settings-hook-${name.slice(2)}`;
      label.className = 'sb-colorway-builder__field';
      input.value = saved[name] ?? '';
      input.autocomplete = 'off';
      input.dataset.hookName = name;
      input.setAttribute('aria-describedby', id);
      details.className = 'sb-colorway-builder__hook-info';
      details.id = id;
      details.textContent = [
        layer,
        fallback && `Default: ${[fallback].flat().join(' or ')}`,
        description,
      ]
        .filter(Boolean)
        .join(' · ');
      label.append(name, input);
      const field = document.createElement('div');
      field.append(label, details);
      edits.push(field);
    }
    fields.replaceChildren(...edits);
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
    status.textContent = options.length ? '' : 'No matching hooks.';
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
