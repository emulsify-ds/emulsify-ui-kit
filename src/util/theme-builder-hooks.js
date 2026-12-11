/**
 * @file Edits a component's documented hooks in the Theme Builder.
 */

import index from '../components/components.json' with { type: 'json' };
import tokens from '../base/tokens/tokens.json' with { type: 'json' };

const components = [...index.components, ...index.layouts];
const componentsByName = new Map();
for (const entry of components) componentsByName.set(entry.name, entry);
const panels = new WeakMap();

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
 * @param {Function} previewComponent - Refreshes an active preview on navigation.
 * @returns {Function} Refresh the visible input values from the draft.
 */
export function initThemeBuilderHooks(panel, builder, previewComponent) {
  if (panels.has(panel)) return panels.get(panel);
  const document = panel.ownerDocument;
  const component = panel.querySelector('[data-hook-component]');
  const search = panel.querySelector('[data-hook-search]');
  const scope = panel.querySelector('[data-hook-scope]');
  const fields = panel.querySelector('[data-hook-fields]');
  const status = panel.querySelector('[data-hook-status]');
  const link = panel.querySelector('[data-hook-story]');
  const stories = new Map();

  /**
   * Finds or creates the hook map for the current scope.
   * @param {object} hooks - Draft hooks by scope.
   * @returns {object} Hook values for the current scope.
   */
  function selectedHooks(hooks) {
    if (scope.value === 'root') return (hooks.root ??= {});
    const [theme, variation] = scope.value.split(':');
    const themes = (hooks.themes ??= {});
    if (!Object.hasOwn(themes, theme)) themes[theme] = {};
    return (themes[theme][variation] ??= {});
  }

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
    if (id) link.href = `./?path=/story/${id}&globals=brand:custom`;
  }

  /** Render the matching fields and their documented fallback and layer. */
  function renderFields() {
    const entry = componentsByName.get(component.value);
    if (!entry) {
      fields.replaceChildren();
      updateLink();
      return;
    }
    const query = search.value.trim().toLowerCase();
    const saved = selectedHooks(builder.getSettings().hooks ?? {});
    const edits = [];
    for (const [name, fallback] of Object.entries(
      entry.styling.customProperties,
    )) {
      if (!entry.title.toLowerCase().includes(query) && !name.includes(query))
        continue;
      const label = document.createElement('label');
      const input = document.createElement('input');
      const details = document.createElement('span');
      const id = `theme-builder-hook-${name.slice(2)}`;
      label.className = 'sb-theme-builder__field';
      input.value = saved[name] ?? '';
      input.autocomplete = 'off';
      input.dataset.hookName = name;
      input.setAttribute('aria-describedby', id);
      details.className = 'sb-theme-builder__hook-info';
      details.id = id;
      details.textContent = `${entry.styling.customPropertyLayers[name]} · Default: ${[fallback].flat().join(' or ')}`;
      label.append(name, input);
      const field = document.createElement('div');
      field.append(label, details);
      edits.push(field);
    }
    fields.replaceChildren(...edits);
    updateLink();
  }

  /** Populate the scopes from the current draft and show matching components. */
  function refresh() {
    const settings = builder.getSettings();
    const scopes = [['root', 'Everywhere']];
    const names = settings.sectionThemes ? [] : Object.keys(tokens.themes);
    for (const { name } of settings.sectionThemes ?? []) names.push(name);
    for (const name of names) {
      for (const variation of ['light', 'dark']) {
        scopes.push([
          `${name}:${variation}`,
          `${tokens.themes[name]?.label ?? name} · ${variation}`,
        ]);
      }
    }
    setOptions(scope, scopes);
    const query = search.value.trim().toLowerCase();
    const options = [];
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
    status.textContent = options.length ? '' : 'No matching component hooks.';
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
    const values = selectedHooks((settings.hooks ??= {}));
    const value = target.value.trim();
    if (value) values[hookName] = value;
    else delete values[hookName];
    try {
      builder.setSettings(settings);
      target.removeAttribute('aria-invalid');
      status.textContent = value
        ? `${hookName} updated.`
        : `${hookName} restored to its default.`;
    } catch (error) {
      target.setAttribute('aria-invalid', 'true');
      status.textContent = error.message;
    }
  }

  search.addEventListener('input', refresh);
  for (const select of [scope, component])
    select.addEventListener('change', renderFields);
  fields.addEventListener('change', save);

  link.addEventListener('click', previewComponent);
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
