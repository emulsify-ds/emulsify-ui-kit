/**
 * @file Presents Text with Media displays in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';

import { argsFromSchema } from '../../util/argsFromSchema.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import '../video/video.js';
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
    text_with_media__text: `<p>Practice framing an interview and recording clear audio in a hands-on workshop. Start by choosing a quiet location and checking how the available light falls on your subject.</p>
<p>Set the camera at eye level, leave room in the frame for movement, and make a short test recording. Review the picture and sound together before changing the setup.</p>
<p>Try recording a nearby flower or another small subject to compare close framing with a wider shot. Take notes on which choices make the subject easiest to follow.</p>`,
    text_with_media__image__caption: 'A camera set up for a location shoot.',
    text_with_media__image__credit: 'UI Kit example image',
    text_with_media__video__caption: 'A bee moving over a flower.',
    text_with_media__video__credit: 'CC0 example video',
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
    text_with_media__display: {
      description:
        'Text with Media Display sets the layout of the media and copy.',
      control: {
        type: 'select',
        labels: {
          'side-by-side': 'Side by Side',
          'text-wrap': 'Text Wrap',
          spotlight: 'Spotlight',
        },
      },
      options: ['side-by-side', 'text-wrap', 'spotlight'],
      table: { category: 'Appearance' },
    },
    text_with_media__media_type: {
      control: { type: 'select', labels: { image: 'Image', video: 'Video' } },
      options: ['image', 'video'],
      table: { category: 'Appearance' },
    },
    text_with_media__media_alignment: {
      control: { type: 'select', labels: { left: 'Left', right: 'Right' } },
      options: ['left', 'right'],
      table: { category: 'Appearance' },
    },
    text_with_media__focus: {
      control: {
        type: 'select',
        labels: { equal: 'Equal', media: 'Media', text: 'Text' },
      },
      options: ['equal', 'media', 'text'],
      table: { category: 'Appearance' },
    },
  },
};

export const TextWithMedia = { name: 'Text with Media' };
