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
      `A long-form [Emulsify blog post](${post.source}) with a lead photograph, section links, nine code samples and three diagrams. In the sample discussion, dates link to individual comments and Reply moves focus to the comment field. The preview never publishes a comment.`,
      [
        'header',
        'page-title',
        'byline',
        'media-box',
        'jump-menu',
        'text',
        'code',
        'table',
        'list',
        'image',
        'pull-quote',
        'heading',
        'tags',
        'link-group',
        'comments',
        'forms',
        'form-input',
        'cta',
        'teaser',
        'footer',
        'container',
        'grid',
      ],
    ),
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
