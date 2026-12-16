/**
 * @file Previews a filterable museum events listing.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { storybookContainerContext } from '../../../util/storybookContainer.js';
import template from './listing-page.twig';
import { pageDocs } from './pages.docs.js';
import {
  loadPageIcons,
  pageGlobals,
  pageParameters,
} from './pages.preview.component.js';

export default {
  title: 'Examples/Listing Page',
  tags: ['autodocs'],
  globals: pageGlobals,
  parameters: {
    ...pageParameters,
    docs: pageDocs(
      'A filtered event listing with a disclosure, native form controls, removable tags, and event cards. The sample form action, removal links, and pager show the URLs supplied by the listing integration.',
      [
        'header',
        'page-title',
        'disclosure',
        'forms',
        'form-input',
        'cta',
        'tags',
        'text',
        'teaser',
        'pager',
        'footer',
        'container',
        'grid',
      ],
    ),
  },
  loaders: [() => loadPageIcons(['chevron-down'])],
  render: renderTwig(template, { context: storybookContainerContext }),
};

export const ListingPage = { name: 'Listing Page' };
