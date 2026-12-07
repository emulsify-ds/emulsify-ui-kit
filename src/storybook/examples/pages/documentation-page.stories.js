/**
 * @file Previews an article with section navigation and a jump list.
 */

import { renderTwig } from '@emulsify/core/storybook';
import '../../../components/back-to-top/back-to-top.js';
import '../../../components/navigation/jump-menu/jump-menu.js';
import template from './documentation-page.twig';
import {
  loadPageIcons,
  pageArgs,
  pageArgTypes,
  pageParameters,
} from './pages.preview.component.js';

export default {
  title: 'Examples/Documentation Page',
  tags: ['autodocs'],
  parameters: {
    ...pageParameters,
    percy: { waitForSelector: '.js-jump-menu[data-jump-menu-ready="true"]' },
  },
  args: pageArgs,
  argTypes: pageArgTypes,
  loaders: [
    () =>
      loadPageIcons([
        'arrow-up',
        'chevron-down',
        'chevron-left',
        'chevron-right',
      ]),
  ],
  render: renderTwig(template),
};

export const DocumentationPage = { name: 'Documentation Page' };
