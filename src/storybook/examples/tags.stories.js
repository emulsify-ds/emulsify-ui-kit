/**
 * @file Shows the highlight accent alongside default and yellow tags.
 */

import { renderTwig } from '@emulsify/core/storybook';
import tagsTwig from '../../components/tags/tags.twig';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import { createContainerThemeControls } from '../../util/storybookContainerControls.js';

const theme = createContainerThemeControls({ componentName: 'Tags' });

export default {
  title: 'Examples/Tags',
  tags: ['!autodocs'],
  args: theme.args,
  argTypes: theme.argTypes,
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
  ),
};

export const Highlight = {};
