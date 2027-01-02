/**
 * @file Supplies shared Storybook appearance controls for Container previews.
 */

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

const gradientLabels = {
  none: 'None',
  'option-1': 'Option 1',
  'option-2': 'Option 2',
  'option-3': 'Option 3',
};

export const gradientControl = appearanceSelect(
  'Brand Gradient',
  Object.keys(gradientLabels),
  gradientLabels,
);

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
