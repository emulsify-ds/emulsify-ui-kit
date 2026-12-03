/**
 * @file Presents the Image story and its figure controls in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';

import { argsFromSchema } from '../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import schema from './image.component.yml';
import docs from './image.docs.js';
import imageTwig from './image.twig';

const widthControls = createContainerWidthControls({ componentName: 'Image' });
const themeControls = createContainerThemeControls({ componentName: 'Image' });
const {
  image__show_caption,
  image__caption,
  image__show_credit,
  image__credit,
  ...imageFixture
} = argsFromSchema(schema.props);

export default {
  title: 'Components/Image',
  tags: ['autodocs'],
  parameters: { docs },
  render: renderTwig(
    withStorybookContainer(
      ({
        image__show_caption,
        image__caption,
        image__show_credit,
        image__credit,
      }) =>
        imageTwig({
          ...imageFixture,
          image__srcset: 'assets/images/example/basic-camera-image.png 847w',
          image__sizes: '(min-width: 768px) 768px, 100vw',
          image__width: 847,
          image__height: 451,
          image__show_caption,
          image__caption,
          image__show_credit,
          image__credit,
        }),
    ),
  ),
  args: {
    ...widthControls.args,
    ...themeControls.args,
    image__show_caption,
    image__caption,
    image__show_credit,
    image__credit,
  },
  argTypes: {
    ...widthControls.argTypes,
    ...themeControls.argTypes,
    image__show_caption: {
      name: 'Show Caption',
      control: 'boolean',
      table: { category: 'Content' },
    },
    image__caption: {
      name: 'Caption',
      control: 'text',
      if: { arg: 'image__show_caption' },
      table: { category: 'Content' },
    },
    image__show_credit: {
      name: 'Show Copyright',
      control: 'boolean',
      table: { category: 'Content' },
    },
    image__credit: {
      name: 'Copyright',
      control: 'text',
      if: { arg: 'image__show_credit' },
      table: { category: 'Content' },
    },
  },
};

export const Image = {};
