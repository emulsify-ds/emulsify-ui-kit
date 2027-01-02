/**
 * @file Presents Colorway Builder with the installed components and skin.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { loadThemingSpecimen } from '../../util/storybook-theming-specimen.js';
import {
  colorwayBuilderContext,
  initColorwayBuilder,
} from '../../util/colorway-builder.js';
import template from './colorway-builder.twig';

export default {
  title: 'Guides/Colorway Builder',
  parameters: { controls: { disable: true } },
  loaders: [loadThemingSpecimen],
  render: renderTwig(() => template(colorwayBuilderContext())),
};

export const ColorwayBuilder = {
  args: { draft: null, panel: null },
  play: ({ canvasElement, args }) => {
    window.Drupal?.attachBehaviors(canvasElement);
    initColorwayBuilder(canvasElement, args);
  },
};
