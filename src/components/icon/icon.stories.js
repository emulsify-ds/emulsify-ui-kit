/**
 * @file Previews every SVG available to Icon in the selected colorway.
 */

import { renderTwig } from '@emulsify/core/storybook';
import gallery from '../../base/icons/icons.twig';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../util/storybookContainer.js';
import docs from './icon.docs.js';

const assets = import.meta.glob('/assets/icons/*.svg');
const icons = Object.keys(assets)
  .map((path) => path.split('/').at(-1).slice(0, -4))
  .sort();

export default {
  title: 'Components/Icon',
  tags: ['autodocs'],
  parameters: { docs },
  render: renderTwig(
    withStorybookContainer(() => gallery({ icons })),
    { context: storybookContainerContext },
  ),
};

export const Icon = {};
