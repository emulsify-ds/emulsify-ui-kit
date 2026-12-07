/**
 * @file Previews a locations page with a sticky jump bar.
 */

import { renderTwig } from '@emulsify/core/storybook';
import '../../../components/navigation/jump-menu/jump-menu.js';
import template from './locations-page.twig';
import {
  loadPageIcons,
  pageArgs,
  pageArgTypes,
  pageParameters,
} from './pages.preview.component.js';

export default {
  title: 'Examples/Locations Page',
  tags: ['autodocs'],
  parameters: {
    ...pageParameters,
    percy: { waitForSelector: '.js-jump-menu[data-jump-menu-ready="true"]' },
  },
  args: pageArgs,
  argTypes: pageArgTypes,
  loaders: [() => loadPageIcons(['chevron-left', 'chevron-right'])],
  render: renderTwig(template),
};

export const LocationsPage = { name: 'Locations Page' };
