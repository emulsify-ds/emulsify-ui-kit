/**
 * @file Previews a search form with paginated museum results.
 */

import { renderTwig } from '@emulsify/core/storybook';
import template from './search-results.twig';
import {
  loadPageIcons,
  pageArgs,
  pageArgTypes,
  pageParameters,
} from './pages.preview.component.js';

export default {
  title: 'Examples/Search Results',
  tags: ['autodocs'],
  parameters: {
    ...pageParameters,
  },
  args: pageArgs,
  argTypes: pageArgTypes,
  loaders: [() => loadPageIcons(['search'])],
  render: renderTwig(template),
};

export const SearchResults = { name: 'Search Results' };
