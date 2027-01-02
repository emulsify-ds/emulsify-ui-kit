/**
 * @file Previews every SVG available to Icon in the selected colorway.
 */

import { renderTwig } from '@emulsify/core/storybook';
import gallery from '../../base/icons/icons.twig';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../util/storybookContainer.js';
import { iconNames, loadStorybookIcons } from '../../util/storybookIcons.js';
import docs from './icon.docs.js';

export default {
  title: 'Components/Icon',
  tags: ['autodocs'],
  loaders: [() => loadStorybookIcons(iconNames)],
  parameters: { docs, controls: { disable: true } },
  render: renderTwig(
    withStorybookContainer(() => gallery({ icons: iconNames })),
    { context: storybookContainerContext },
  ),
};

export const Icon = { name: 'Twig', parameters: { emulsifyPrimaryOnly: true } };
