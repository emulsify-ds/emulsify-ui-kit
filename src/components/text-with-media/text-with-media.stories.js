/**
 * @file Presents Text with Media displays in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';

import { argsFromSchema } from '../../util/argsFromSchema.js';
import { storybookContainerContext } from '../../util/storybookContainer.js';
import {
  createContainerWidthControls,
  gradientControl,
} from '../../util/storybookContainerControls.js';
import '../video/video.js';
import schema from './text-with-media.component.yml';
import docs from './text-with-media.docs.js';
import textWithMediaTwig from './text-with-media.twig';

const widthControls = createContainerWidthControls({
  componentName: 'Text with Media',
  defaultWidth: schema.props.properties.text_with_media__width.default,
});
const schemaArgs = argsFromSchema(schema.props);
const {
  text_with_media__gradient,
  text_with_media__heading,
  text_with_media__text,
  text_with_media__display,
  text_with_media__media_type,
  text_with_media__media_alignment,
  text_with_media__focus,
  ...fixture
} = {
  ...schemaArgs,
  text_with_media__text: `<p>Practice framing an interview and recording clear audio in a hands-on workshop. Start by choosing a quiet location and checking how the available light falls on your subject.</p>
<p>Set the camera at eye level, leave room in the frame for movement, and make a short test recording. Review the picture and sound together before changing the setup.</p>
<p>Try recording a nearby flower or another small subject to compare close framing with a wider shot. Take notes on which choices make the subject easiest to follow.</p>`,
  text_with_media__image: {
    ...schemaArgs.text_with_media__image,
    caption: 'A camera set up for a location shoot.',
    credit: 'UI Kit example image',
  },
  text_with_media__video: {
    ...schemaArgs.text_with_media__video,
    caption: 'A bee moving over a flower.',
    credit: 'CC0 example video',
  },
  text_with_media__ctas: [
    { content: 'View workshop dates', url: '/workshops/dates' },
    { content: 'Read the equipment guide', url: '/workshops/equipment' },
  ],
};

export default {
  title: 'Components/Text with Media',
  tags: ['autodocs'],
  parameters: { docs },
  render: renderTwig(
    ({ width, colorway, colorwayVariation, ...args }) =>
      textWithMediaTwig({
        ...fixture,
        ...args,
        text_with_media__width: width,
        text_with_media__colorway: colorway,
        text_with_media__colorway__variation: colorwayVariation,
        text_with_media__show_background: true,
      }),
    { context: storybookContainerContext },
  ),
  args: {
    ...widthControls.args,
    text_with_media__gradient,
    text_with_media__display,
    text_with_media__media_alignment,
    text_with_media__focus,
    text_with_media__heading,
    text_with_media__text,
    text_with_media__media_type,
  },
  argTypes: {
    ...widthControls.argTypes,
    text_with_media__gradient: gradientControl,
    text_with_media__display: {
      name: 'Text with Media Display',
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
    text_with_media__media_alignment: {
      name: 'Media Alignment',
      control: { type: 'select', labels: { left: 'Left', right: 'Right' } },
      options: ['left', 'right'],
      table: { category: 'Appearance' },
    },
    text_with_media__focus: {
      name: 'Text with Media Focus',
      control: {
        type: 'select',
        labels: { equal: 'Equal', media: 'Media', text: 'Text' },
      },
      options: ['equal', 'media', 'text'],
      table: { category: 'Appearance' },
    },
    text_with_media__heading: {
      name: 'Heading',
      control: 'text',
      table: { category: 'Content' },
    },
    text_with_media__text: {
      name: 'Text',
      control: 'text',
      table: { category: 'Content' },
    },
    text_with_media__media_type: {
      name: 'Media Type',
      control: { type: 'select', labels: { image: 'Image', video: 'Video' } },
      options: ['image', 'video'],
      table: { category: 'Content' },
    },
  },
};

export const TextWithMedia = { name: 'Text with Media' };
