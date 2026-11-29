/**
 * @file Presents Components/Video examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';

import { argsFromSchema } from '../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import { createContainerThemeControls } from '../../util/storybookContainerControls.js';
import schema from './video.component.yml';
import docs from './video.docs.js';
import './video.js';
import videoTwig from './video.twig';

const themeControls = createContainerThemeControls();
const html5Sources = [
  {
    src: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
    type: 'video/mp4',
  },
];

export default {
  title: 'Components/Video',
  tags: ['autodocs'],
  parameters: { docs },
  render: renderTwig(withStorybookContainer(videoTwig)),
  args: {
    ...argsFromSchema(schema.props),
    ...themeControls.args,
  },
  argTypes: {
    ...themeControls.argTypes,
    video__type: { control: 'select', options: ['html5', 'embed'] },
    video__aspect_ratio: { control: 'select', options: ['16:9', '4:3', '1:1'] },
  },
};

export const VideoHtml5 = {
  name: 'HTML5 Video',
  // Keep the existing Percy baseline under its original snapshot name.
  parameters: { percy: { name: 'Components/Video: Video Html 5' } },
  args: {
    video__title: 'Bee on a flower',
    video__sources: html5Sources,
    video__tracks: [
      {
        src: 'assets/video/flower.en.vtt',
        kind: 'captions',
        srclang: 'en',
        label: 'English',
        default: true,
      },
    ],
    video__poster: 'assets/images/example/basic-camera-image.png',
    video__caption: 'A short video of a bee on a flower.',
  },
};

export const VideoEmbed = {
  args: {
    video__type: 'embed',
    video__title: 'Component-Based Theming in Drupal',
    video__embed_url: 'https://www.youtube-nocookie.com/embed/YRnVnlhjOBs',
  },
};
