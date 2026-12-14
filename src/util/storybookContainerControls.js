/**
 * @file Supplies shared Storybook appearance controls for Container previews.
 */

import tokens from '../base/tokens/tokens.json' with { type: 'json' };

const themeLabels = {};
for (const [name, { label }] of Object.entries(tokens.colorways)) {
  themeLabels[name] = label;
}

/**
 * Build a select control under the shared Appearance category.
 *
 * @param {string} name - Human-readable name displayed in the Controls panel.
 * @param {string[]} options - Supported values for this appearance setting.
 * @param {object} [labels] - Display names keyed by option value.
 * @param {object} [condition] - Storybook condition controlling visibility.
 * @returns {object} A Storybook arg type for a select control.
 */
function appearanceSelect(name, options, labels, condition) {
  return {
    name,
    control: labels ? { type: 'select', labels } : 'select',
    options,
    ...(condition ? { if: { ...condition } } : {}),
    table: { category: 'Appearance' },
  };
}

/**
 * Expose the Container widths that preview markup accepts.
 *
 * @param {object} [options] - Control configuration.
 * @param {string} [options.widthArg='width'] - Storybook arg holding the width.
 * @param {string} [options.componentName] - Component name for the control label.
 * @param {string} [options.defaultWidth='content'] - Initially selected width.
 * @param {object} [options.condition] - Storybook condition controlling visibility.
 * @returns {object} The width control and its default arg.
 */
export function createContainerWidthControls({
  widthArg = 'width',
  componentName,
  defaultWidth = 'content',
  condition,
} = {}) {
  const labels = componentName && {
    narrow: 'Narrow',
    content: 'Standard',
    wide: 'Wide',
    full: 'Full',
  };

  return {
    argTypes: {
      [widthArg]: appearanceSelect(
        componentName ? `${componentName} Width` : 'Container width',
        ['narrow', 'content', 'wide', 'full'],
        labels,
        condition,
      ),
    },
    args: { [widthArg]: defaultWidth },
  };
}

/**
 * Expose the named colorways and their light and dark variations.
 *
 * @param {object} [options] - Control configuration.
 * @param {string} [options.themeArg='theme'] - Storybook arg holding the theme.
 * @param {string} [options.themeVariationArg='themeVariation'] - Storybook arg holding the variation.
 * @param {string} [options.componentName] - Component name for the control labels.
 * @param {object} [options.condition] - Storybook condition controlling visibility of both controls.
 * @returns {object} The theme controls and their default light args.
 */
export function createContainerThemeControls({
  themeArg = 'theme',
  themeVariationArg = 'themeVariation',
  componentName,
  condition,
} = {}) {
  return {
    argTypes: {
      [themeArg]: appearanceSelect(
        componentName ? `${componentName} Colorway` : 'Container colorway',
        Object.keys(themeLabels),
        themeLabels,
        condition,
      ),
      [themeVariationArg]: appearanceSelect(
        componentName
          ? `${componentName} Colorway Variation`
          : 'Colorway variation',
        ['light', 'dark'],
        { light: 'Light', dark: 'Dark' },
        condition,
      ),
    },
    args: { [themeArg]: tokens.defaultColorway, [themeVariationArg]: 'light' },
  };
}
