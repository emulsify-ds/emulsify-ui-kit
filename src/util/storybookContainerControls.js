/**
 * @file Supplies shared Storybook appearance controls for Container previews.
 */

/**
 * Build a select control under the shared Appearance category.
 *
 * @param {string} name - Human-readable name displayed in the Controls panel.
 * @param {string[]} options - Supported values for this appearance setting.
 * @returns {object} A Storybook arg type for a select control.
 */
function appearanceSelect(name, options) {
  return {
    name,
    control: 'select',
    options,
    table: { category: 'Appearance' },
  };
}

/**
 * Expose the Container widths that preview markup accepts.
 *
 * @returns {object} The width control and its content-width default.
 */
export function createContainerWidthControls() {
  return {
    argTypes: {
      width: appearanceSelect('Container width', [
        'narrow',
        'content',
        'wide',
        'full',
      ]),
    },
    args: { width: 'content' },
  };
}

/**
 * Expose both theme and variation so dark previews can use the same story.
 *
 * @returns {object} The theme controls and their default light args.
 */
export function createContainerThemeControls() {
  return {
    argTypes: {
      theme: appearanceSelect('Container theme', ['default']),
      themeVariation: appearanceSelect('Theme variation', ['light', 'dark']),
    },
    args: { theme: 'default', themeVariation: 'light' },
  };
}
