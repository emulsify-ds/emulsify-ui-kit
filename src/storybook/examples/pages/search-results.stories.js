/**
 * @file Previews a search form with paginated museum results.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { storybookContainerContext } from '../../../util/storybookContainer.js';
import template from './search-results.twig';
import { pageDocs } from './pages.docs.js';
import {
  loadPageIcons,
  pageGlobals,
  pageParameters,
} from './pages.preview.component.js';

export default {
  title: 'Examples/Search Results',
  tags: ['autodocs'],
  globals: pageGlobals,
  parameters: {
    ...pageParameters,
    docs: pageDocs(
      'A museum search with a labelled search field, a result count, and a list of result teasers. The example shows the first page of a search for aurora.',
      [
        'header',
        'page-title',
        'search',
        'text',
        'teaser',
        'pager',
        'footer',
        'container',
        'grid',
      ],
    ),
  },
  loaders: [() => loadPageIcons(['search'])],
  render: renderTwig(template, { context: storybookContainerContext }),
};

export const SearchResults = { name: 'Search Results' };
