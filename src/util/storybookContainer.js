/**
 * @file Wraps Storybook previews in Container markup driven by appearance controls.
 */

import container from '../layout/container/container.twig';
import { installedColorways } from './storybook-colorways.js';

export const storybookContainerContext = installedColorways.context;
const defaultColorway = storybookContainerContext({}).colorway;

/**
 * Build a Container renderer that forwards the active args to a Twig callback.
 *
 * @param {function(object): string} render - Callback that renders the component markup.
 * @param {object} [options] - Wrapper settings that take precedence over story args.
 * @param {string} [options.colorway] - Colorway name for the preview wrapper.
 * @param {string} [options.colorwayVariation] - Light or dark colorway variation.
 * @param {string} [options.componentWidth] - Container width token.
 * @param {string} [options.componentAlignment] - Horizontal alignment token.
 * @param {string} [options.spacing] - Container spacing token.
 * @param {string} [options.innerClass] - Additional classes for the inner wrapper.
 * @param {boolean} [options.showBackground] - Whether to render the colorway background.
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
      colorway = args.colorway ?? defaultColorway,
      colorwayVariation = args.colorwayVariation ?? 'light',
      componentWidth = args.width ?? 'content',
      componentAlignment = args.alignment ?? 'center',
      spacing = args.spacing ?? 'one',
      innerClass,
      showBackground = args.showBackground ?? true,
    } = options;
    return container({
      container__colorway: colorway,
      container__colorway__variation: colorwayVariation,
      container__width: componentWidth,
      container__alignment: componentAlignment,
      container__spacing: spacing,
      container__show_background: showBackground,
      container__gradient: args.gradient,
      container__inner__additional_classes: innerClass ? [innerClass] : [],
      container__content: render(args),
    });
  };
}
