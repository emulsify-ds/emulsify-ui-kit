/**
 * @file Previews a filterable museum events listing.
 */

import { renderTwig } from '@emulsify/core/storybook';
import template from './listing-page.twig';
import {
  loadPageIcons,
  pageArgs,
  pageArgTypes,
  pageParameters,
} from './pages.preview.component.js';

export default {
  title: 'Examples/Listing Page',
  tags: ['autodocs'],
  parameters: {
    ...pageParameters,
  },
  args: pageArgs,
  argTypes: pageArgTypes,
  loaders: [() => loadPageIcons(['chevron-down'])],
  render: renderTwig(template),
};

export const ListingPage = { name: 'Listing Page' };
