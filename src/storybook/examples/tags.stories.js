/**
 * @file Shows the highlight accent alongside default and yellow tags.
 */

import { renderTwig } from '@emulsify/core/storybook';
import tagsTwig from '../../components/tags/tags.twig';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../util/storybookContainer.js';

export default {
  title: 'Examples/Tags',
  tags: ['!autodocs'],
  render: renderTwig(
    withStorybookContainer(() =>
      tagsTwig({
        tags__items: [
          { title: 'Exhibition' },
          { title: 'Family', color: 'highlight', url: '/topics/family' },
          { title: 'New', color: 'yellow' },
          { title: 'Free with admission' },
        ],
      }),
    ),
    { context: storybookContainerContext },
  ),
};

export const Highlight = {};
