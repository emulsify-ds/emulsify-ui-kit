/**
 * @file Presents the Embed component controls in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import schema from './embed.component.yml';
import docs from './embed.docs.js';
import template from './embed.twig';

const widthControls = createContainerWidthControls({
  componentName: 'Embed',
  defaultWidth: schema.props.properties.embed__width.default,
});
const themeControls = createContainerThemeControls({ componentName: 'Embed' });
const { embed__alignment, embed__ratio, ...fixture } = argsFromSchema(
  schema.props,
);
const videoFixture = {
  embed__heading: 'Bee on a flower',
  embed__title: 'Bee on a flower video',
  embed__text: null,
  embed__caption: 'Watch a bee move over the petals of a flower.',
  embed__src: './embed/video.html',
};
const mapFixture = {
  embed__heading: 'Find the library',
  embed__title: 'Map of the library neighborhood',
  embed__text: null,
  embed__caption: 'The entrance faces Main Street.',
  embed__src: './embed/map.html',
};

export default {
  title: 'Components/Embed',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        {
          name: 'Components/Embed: Map',
          args: { embedSource: 'map', embed__ratio: '4-3' },
        },
      ],
    },
  },
  render: renderTwig(({ width, theme, themeVariation, embedSource, ...args }) =>
    template({
      ...fixture,
      ...args,
      ...(embedSource === 'map' ? mapFixture : videoFixture),
      embed__width: width,
      embed__colorway: theme,
      embed__colorway__variation: themeVariation,
      embed__show_background: true,
    }),
  ),
  args: {
    ...widthControls.args,
    ...themeControls.args,
    embed__alignment,
    embed__ratio,
    embedSource: 'video',
  },
  argTypes: {
    ...widthControls.argTypes,
    ...themeControls.argTypes,
    embed__alignment: {
      name: 'Embed Alignment',
      control: {
        type: 'select',
        labels: { left: 'Left', center: 'Center', right: 'Right' },
      },
      options: ['left', 'center', 'right'],
      table: { category: 'Appearance' },
    },
    embed__ratio: {
      name: 'Aspect Ratio',
      control: {
        type: 'select',
        labels: { '16-9': '16:9', '4-3': '4:3', '1-1': '1:1' },
      },
      options: ['16-9', '4-3', '1-1'],
      table: { category: 'Appearance' },
    },
    embedSource: {
      name: 'Embed Source',
      control: { type: 'select', labels: { video: 'Video', map: 'Map' } },
      options: ['video', 'map'],
      table: { category: 'Content' },
    },
  },
};

export const Embed = {};
