/**
 * @file Presents Components/Text with Media examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';

import { argsFromSchema } from '../../util/argsFromSchema.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import schema from './text-with-media.component.yml';
import docs from './text-with-media.docs.js';
import textWithMediaTwig from './text-with-media.twig';

const themeControls = createContainerThemeControls();
const widthControls = createContainerWidthControls();

export default {
  title: 'Components/Text with Media',
  tags: ['autodocs'],
  parameters: { docs },
  render: renderTwig(({ themeVariation, ...args }) =>
    textWithMediaTwig({
      ...args,
      text_with_media__theme__variation: themeVariation,
    }),
  ),
  args: {
    ...argsFromSchema(schema.props),
    text_with_media__theme: themeControls.args.theme,
    themeVariation: themeControls.args.themeVariation,
    text_with_media__bg_color: true,
    text_with_media__ctas: [
      { content: 'View workshop dates', url: '/workshops/dates' },
      { content: 'Read the equipment guide', url: '/workshops/equipment' },
    ],
  },
  argTypes: {
    text_with_media__text: { control: 'text' },
    text_with_media__width: widthControls.argTypes.width,
    text_with_media__theme: themeControls.argTypes.theme,
    themeVariation: themeControls.argTypes.themeVariation,
    text_with_media__media_alignment: {
      control: 'select',
      options: ['left', 'right'],
      table: { category: 'Appearance' },
    },
    text_with_media__focus: {
      control: 'select',
      options: ['equal', 'media', 'text'],
      table: { category: 'Appearance' },
    },
  },
};

export const TextWithMedia = {};

export const ImageRight = {
  args: {
    text_with_media__media_alignment: 'right',
    text_with_media__focus: 'media',
    text_with_media__image__caption: 'A camera set up for a location shoot.',
    themeVariation: 'dark',
  },
};
