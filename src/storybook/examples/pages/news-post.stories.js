/**
 * @file Previews a long-form Emulsify blog post with in-page navigation.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { storybookContainerContext } from '../../../util/storybookContainer.js';
import '../../../components/navigation/jump-menu/jump-menu.js';
import '../../../components/code/code.js';
import '../../../components/table/table.js';
import template from './news-post.twig';
import post from './news-post.yml';
import { pageDocs } from './pages.docs.js';
import {
  loadPageIcons,
  pageGlobals,
  pageParameters,
} from './pages.preview.component.js';

export default {
  title: 'Examples/News Post',
  tags: ['autodocs'],
  globals: pageGlobals,
  parameters: {
    ...pageParameters,
    docs: pageDocs(
      `A long-form [Emulsify blog post](${post.source}) with a lead photograph, section links, nine code samples and placeholders for the three original figures.`,
      [
        'header',
        'page-title',
        'media-box',
        'jump-menu',
        'text',
        'code',
        'table',
        'list',
        'image',
        'placeholder',
        'pull-quote',
        'summary-box',
        'tags',
        'resource-list',
        'link-group',
        'teaser',
        'footer',
        'container',
        'grid',
      ],
    ),
    percy: {
      ...pageParameters.percy,
      waitForSelector: '.js-jump-menu[data-jump-menu-ready="true"]',
    },
  },
  loaders: [() => loadPageIcons(['copy', 'check', 'arrow-right'])],
  render: renderTwig(template, {
    context: (args, storyContext) => ({
      ...storybookContainerContext(args, storyContext),
      post,
    }),
  }),
};

export const NewsPost = { name: 'News Post' };
