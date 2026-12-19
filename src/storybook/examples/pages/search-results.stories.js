/**
 * @file Previews a search form with paginated museum results.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { storybookContainerContext } from '../../../util/storybookContainer.js';
import { emptyResults } from '../../../util/storybook-section-states.js';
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
  args: { noResults: false },
  argTypes: { noResults: { table: { disable: true } } },
  parameters: {
    ...pageParameters,
    percy: {
      ...pageParameters.percy,
      additionalSnapshots: [
        ...pageParameters.percy.additionalSnapshots,
        emptyResults,
      ],
    },
    docs: pageDocs(
      'A museum search with a labelled search field, a result count, and a list of result teasers. The example shows the first page of a search for aurora. See <a href="./?path=/story/examples-search-results--search-results&args=noResults:!true" target="_blank" rel="noopener">a search with no results</a> for ways to help readers continue.',
      [
        'header',
        'page-title',
        'search',
        'heading',
        'text',
        'cta',
        'teaser',
        'pager',
        'footer',
        'container',
        'grid',
      ],
    ),
  },
  loaders: [() => loadPageIcons(['search'])],
  render: renderTwig(template, {
    context: ({ noResults, ...args }, storyContext) => ({
      ...storybookContainerContext(args, storyContext),
      search_results__empty: noResults,
    }),
  }),
};

export const SearchResults = { name: 'Search Results' };
