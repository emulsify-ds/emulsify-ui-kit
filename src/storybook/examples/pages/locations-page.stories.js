/**
 * @file Previews a locations page with a sticky jump bar.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { storybookContainerContext } from '../../../util/storybookContainer.js';
import '../../../components/navigation/jump-menu/jump-menu.js';
import template from './locations-page.twig';
import { pageDocs } from './pages.docs.js';
import {
  loadPageIcons,
  pageGlobals,
  pageParameters,
} from './pages.preview.component.js';

export default {
  title: 'Examples/Locations Page',
  tags: ['autodocs'],
  globals: pageGlobals,
  parameters: {
    ...pageParameters,
    docs: pageDocs(
      'A Hero introduces four photographed landscapes. A sticky Jump Menu follows the section in view, and a Callout gives readers a next step.',
      [
        'header',
        'hero',
        'jump-menu',
        'text-with-media',
        'callout',
        'footer',
        'container',
      ],
    ),
    percy: {
      ...pageParameters.percy,
      waitForSelector: '.js-jump-menu[data-jump-menu-ready="true"]',
    },
  },
  loaders: [() => loadPageIcons(['chevron-left', 'chevron-right'])],
  render: renderTwig(template, { context: storybookContainerContext }),
};

export const LocationsPage = { name: 'Locations Page' };
