/**
 * @file Previews every SVG available to Icon in the selected theme.
 */

import { renderTwig } from '@emulsify/core/storybook';
import gallery from '../../base/icons/icons.twig';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import { createContainerThemeControls } from '../../util/storybookContainerControls.js';
import docs from './icon.docs.js';

const theme = createContainerThemeControls({ componentName: 'Icon' });
const assets = import.meta.glob('/assets/icons/*.svg');
const icons = Object.keys(assets)
  .map((path) => path.split('/').at(-1).slice(0, -4))
  .sort();

export default {
  title: 'Components/Icon',
  tags: ['autodocs'],
  parameters: { docs },
  render: renderTwig(withStorybookContainer(() => gallery({ icons }))),
  args: theme.args,
  argTypes: theme.argTypes,
};

export const Icon = {};
