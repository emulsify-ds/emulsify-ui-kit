/**
 * @file Previews an event with a featured photograph, details, and a registration link.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { storybookContainerContext } from '../../../util/storybookContainer.js';
import template from './event-page.twig';
import { pageDocs } from './pages.docs.js';
import {
  loadPageIcons,
  pageGlobals,
  pageParameters,
} from './pages.preview.component.js';

export default {
  title: 'Examples/Event Page',
  tags: ['autodocs'],
  globals: pageGlobals,
  parameters: {
    ...pageParameters,
    docs: pageDocs(
      'A museum workshop page with a credited photograph, date, time, venue, and description. A callout closes the page with a registration link.',
      [
        'header',
        'page-title',
        'image',
        'detail-list',
        'text',
        'callout',
        'footer',
        'container',
      ],
    ),
  },
  loaders: [() => loadPageIcons(['calendar', 'clock', 'location'])],
  render: renderTwig(template, { context: storybookContainerContext }),
};

export const EventPage = { name: 'Event Page' };
