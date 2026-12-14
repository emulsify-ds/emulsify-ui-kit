/**
 * @file Wraps Storybook previews in Container markup driven by appearance controls.
 */

import tokens from '../base/tokens/tokens.json' with { type: 'json' };

const htmlEntities = { '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;' };

/**
 * Escape control args before interpolating them into HTML attributes.
 *
 * @param {*} value - Wrapper attribute value from the story or its options.
 * @returns {string} The attribute value with HTML delimiters encoded.
 */
function escapeAttribute(value) {
  return String(value).replace(
    /[&"<>]/g,
    /**
     * Look up the entity for the matched HTML delimiter.
     *
     * @param {string} character - One character matched by the escape pattern.
     * @returns {string} The corresponding HTML entity.
     */
    (character) => htmlEntities[character],
  );
}

/**
 * Build a Container renderer that forwards the active args to a Twig callback.
 *
 * @param {function(object): string} render - Callback that renders the component markup.
 * @param {object} [options] - Wrapper settings that take precedence over story args.
 * @param {string} [options.theme] - Theme name for the preview wrapper.
 * @param {string} [options.themeVariation] - Light or dark theme variation.
 * @param {string} [options.componentWidth] - Container width token.
 * @param {string} [options.componentAlignment] - Horizontal alignment token.
 * @param {string} [options.spacing] - Container spacing token.
 * @param {string} [options.innerClass] - Additional classes for the inner wrapper.
 * @param {boolean} [options.showBackground] - Whether to render the themed background.
 * @returns {function(object=): string} A story renderer that adds Container markup.
 */
export function withStorybookContainer(render, options = {}) {
  /**
   * Render the wrapper and component using the current story args.
   *
   * @param {object} [args] - The controls and input props for the current render.
   * @returns {string} The wrapped component markup.
   */
  return (args = {}) => {
    // Read args for each render so changing a Storybook control updates the wrapper.
    const {
      theme = args.theme ?? tokens.defaultColorway,
      themeVariation = args.themeVariation ?? 'light',
      componentWidth = args.width ?? 'content',
      componentAlignment = args.alignment ?? 'center',
      spacing = args.spacing ?? 'one',
      innerClass,
      showBackground = args.showBackground ?? true,
    } = options;
    const componentTheme = [theme, themeVariation].filter(Boolean).join(' ');
    const innerClasses = ['container__inner', innerClass]
      .filter(Boolean)
      .join(' ');

    const background = showBackground ? ' container--with-bg' : '';
    // Omit the background attribute entirely to match Container's unthemed variant.
    const backgroundAttribute = showBackground
      ? ' data-component-bg="true"'
      : '';

    return `<div class="container${background}"${backgroundAttribute}
      data-component-theme="${escapeAttribute(componentTheme)}"
      data-component-width="${escapeAttribute(componentWidth)}"
      data-component-alignment="${escapeAttribute(componentAlignment)}"
      data-component-spacing="${escapeAttribute(spacing)}">
      <div class="${escapeAttribute(innerClasses)}">${render(args)}</div>
    </div>`;
  };
}
