/**
 * @file Previews teaser styles, media layouts, and optional content.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import schema from './teaser.component.yml';
import docs from './teaser.docs.js';
import teaserTwig from './teaser.twig';

const themeControls = createContainerThemeControls({ componentName: 'Teaser' });
const widthControls = createContainerWidthControls({
  componentName: 'Teaser',
  defaultWidth: 'narrow',
});
const {
  teaser__style: teaserStyle,
  teaser__layout: teaserLayout,
  teaser__media__alignment: teaserMediaAlignment,
  teaser__media__shape: teaserMediaShape,
  teaser__show_media: teaserShowMedia,
  teaser__meta: metadata,
  teaser__ctas: actions,
  ...fixture
} = argsFromSchema(schema.props);
const workspaceFixture = {
  teaser__heading: 'Reserve a workspace',
  teaser__content: 'Book a quiet room for your next project.',
  teaser__url: null,
};
const workspaceActions = [
  { content: 'Reserve a workspace', url: '#workspaces' },
];
const styleLabels = {
  minimal: 'Minimal',
  framed: 'Framed',
  card: 'Card',
  postcard: 'Postcard',
  spotlight: 'Spotlight',
};
const shapeLabels = {
  landscape: 'Landscape',
  portrait: 'Portrait',
  square: 'Square',
  circle: 'Circle',
};
const appearance = { category: 'Appearance' };
const content = { category: 'Content' };
const withMedia = { arg: 'teaserShowMedia', truthy: true };
const previewArgs = {
  ...widthControls.args,
  ...themeControls.args,
  teaserStyle,
  teaserLayout,
  teaserMediaAlignment,
  teaserMediaShape,
  teaserExample: 'workshop',
  teaserShowMedia,
  showMetadata: true,
  showActions: true,
};

export default {
  title: 'Components/Teaser',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        { name: 'Components/Teaser: Card', args: { teaserStyle: 'card' } },
        {
          name: 'Components/Teaser: Inline',
          args: {
            width: 'wide',
            teaserLayout: 'inline',
            teaserStyle: 'spotlight',
            teaserMediaAlignment: 'left',
            teaserMediaShape: 'square',
          },
        },
        {
          name: 'Components/Teaser: Without Media',
          args: {
            teaserExample: 'workspace',
            teaserStyle: 'framed',
            teaserShowMedia: false,
            showMetadata: false,
            showActions: false,
          },
        },
        // The default, Card, and Inline snapshots already cover Minimal
        // stacked, Card stacked, and Spotlight inline, respectively.
        ...['framed', 'postcard', 'spotlight'].map((style) => ({
          name: `Components/Teaser: ${styleLabels[style]} Stacked`,
          args: { teaserStyle: style, teaserLayout: 'stacked' },
        })),
        ...['minimal', 'framed', 'card', 'postcard'].map((style) => ({
          name: `Components/Teaser: ${styleLabels[style]} Inline`,
          args: {
            width: 'wide',
            teaserStyle: style,
            teaserLayout: 'inline',
          },
        })),
      ].map((snapshot) => ({
        ...snapshot,
        // Percy reuses the preview and merges new args into the previous state.
        args: { ...previewArgs, ...snapshot.args },
      })),
    },
  },
  render: renderTwig(
    withStorybookContainer(
      ({
        teaserExample,
        teaserStyle,
        teaserLayout,
        teaserMediaAlignment,
        teaserMediaShape,
        teaserShowMedia,
        showMetadata,
        showActions,
      }) => {
        const workspace = teaserExample === 'workspace';
        const currentActions = workspace ? workspaceActions : actions;
        return teaserTwig({
          ...fixture,
          ...(workspace ? workspaceFixture : {}),
          teaser__style: teaserStyle,
          teaser__layout: teaserLayout,
          teaser__media__alignment: teaserMediaAlignment,
          teaser__media__shape: teaserMediaShape,
          teaser__show_media: teaserShowMedia,
          teaser__meta: showMetadata ? metadata : [],
          teaser__ctas: showActions ? currentActions : [],
          teaser__image: { ...fixture.teaser__image, width: 847, height: 451 },
        });
      },
    ),
  ),
  args: previewArgs,
  argTypes: {
    ...widthControls.argTypes,
    ...themeControls.argTypes,
    teaserStyle: {
      name: 'Teaser Style',
      control: { type: 'select', labels: styleLabels },
      options: Object.keys(styleLabels),
      table: appearance,
    },
    teaserLayout: {
      name: 'Teaser Layout',
      description:
        'Inline places media beside the copy when the card has room.',
      control: {
        type: 'select',
        labels: { stacked: 'Stacked', inline: 'Inline' },
      },
      options: ['stacked', 'inline'],
      table: appearance,
    },
    teaserMediaAlignment: {
      name: 'Media Alignment',
      description: 'Places the media at the start or end of the inline layout.',
      control: { type: 'select', labels: { left: 'Left', right: 'Right' } },
      options: ['left', 'right'],
      if: withMedia,
      table: appearance,
    },
    teaserMediaShape: {
      name: 'Media Shape',
      control: { type: 'select', labels: shapeLabels },
      options: Object.keys(shapeLabels),
      if: withMedia,
      table: appearance,
    },
    teaserExample: {
      name: 'Teaser Example',
      control: {
        type: 'select',
        labels: {
          workshop: 'Workshop Program',
          workspace: 'Workspace Booking',
        },
      },
      options: ['workshop', 'workspace'],
      table: content,
    },
    teaserShowMedia: {
      name: 'Show Media',
      control: 'boolean',
      table: content,
    },
    showMetadata: {
      name: 'Show Metadata',
      control: 'boolean',
      table: content,
    },
    showActions: {
      name: 'Show Actions',
      control: 'boolean',
      table: content,
    },
  },
};

export const Teaser = {};
