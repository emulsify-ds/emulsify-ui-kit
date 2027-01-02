/**
 * @file Compares a skin's elevation roles on plain, textured and dark grounds.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { storybookContainerContext } from '../../util/storybookContainer.js';
import { tokenRows } from '../../util/token-story.js';
import tokens from '../tokens/tokens.json' with { type: 'json' };
import template from './elevation.twig';

export default {
  title: 'Base/Elevation',
  parameters: { controls: { disable: true } },
  render: renderTwig(template, { context: storybookContainerContext }),
};

export const Elevation = {
  args: {
    roles: tokenRows(tokens.elevation, 'el'),
  },
};
