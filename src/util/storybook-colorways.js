/**
 * @file Resolves Storybook colorway choices from the installed token roster.
 */
import tokens from '../base/tokens/tokens.json' with { type: 'json' };

/**
 * Build the toolbar and the render-time fallback from the same ordered names.
 * @param {object} source - Installed colorway metadata.
 * @returns {object} Toolbar choices, default and story context callback.
 */
export function colorwayChoices(source = tokens) {
  const items = [];
  let fallback;
  for (const [value, { label }] of Object.entries(source.colorways)) {
    const item = { value, title: label };
    items.push(item);
    if (value === source.defaultColorway) fallback = item;
  }
  if (!items.length) items.push({ value: 'system', title: 'System' });
  const selected = fallback ?? items[0];

  /**
   * Supply the current selection before Twig renders, including stale URLs.
   * @param {object} args - Controls of the current story.
   * @param {object} [storyContext] - Core's render context.
   * @returns {object} Component args with the resolved Container selection.
   */
  function context(args, storyContext) {
    const globals = storyContext?.globals ?? {};
    const name = Object.hasOwn(source.colorways, globals.colorway)
      ? globals.colorway
      : selected.value;
    return {
      ...args,
      colorway: name === 'system' ? null : name,
      colorwayVariation:
        globals.colorwayVariation === 'dark' ? 'dark' : 'light',
    };
  }

  return { items, selected, context };
}

export const installedColorways = colorwayChoices();
