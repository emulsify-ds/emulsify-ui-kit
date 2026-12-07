/**
 * @file Previews an event with a featured photograph, details, and a registration link.
 */

import { renderTwig } from '@emulsify/core/storybook';
import template from './event-page.twig';
import {
  loadPageIcons,
  pageArgs,
  pageArgTypes,
  pageParameters,
} from './pages.preview.component.js';

export default {
  title: 'Examples/Event Page',
  tags: ['autodocs'],
  parameters: {
    ...pageParameters,
  },
  args: pageArgs,
  argTypes: pageArgTypes,
  loaders: [() => loadPageIcons(['calendar', 'clock', 'location'])],
  render: renderTwig(template),
};

export const EventPage = { name: 'Event Page' };
