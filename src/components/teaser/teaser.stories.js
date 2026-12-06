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
  teaser__style,
  teaser__layout,
  teaser__media__alignment,
  teaser__media__shape,
  teaser__show_media,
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
const withMedia = { arg: 'teaser__show_media', truthy: true };

export default {
  title: 'Components/Teaser',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        { name: 'Components/Teaser: Card', args: { teaser__style: 'card' } },
        {
          name: 'Components/Teaser: Inline',
          args: {
            width: 'wide',
            teaser__layout: 'inline',
            teaser__style: 'spotlight',
            teaser__media__alignment: 'left',
            teaser__media__shape: 'square',
          },
        },
        {
          name: 'Components/Teaser: Without Media',
          args: {
            teaserExample: 'workspace',
            teaser__style: 'framed',
            teaser__show_media: false,
            showMetadata: false,
            showActions: false,
          },
        },
      ],
    },
  },
  render: renderTwig(
    withStorybookContainer(
      ({
        teaserExample,
        teaser__style,
        teaser__layout,
        teaser__media__alignment,
        teaser__media__shape,
        teaser__show_media,
        showMetadata,
        showActions,
      }) => {
        const workspace = teaserExample === 'workspace';
        const currentActions = workspace ? workspaceActions : actions;
        return teaserTwig({
          ...fixture,
          ...(workspace ? workspaceFixture : {}),
          teaser__style,
          teaser__layout,
          teaser__media__alignment,
          teaser__media__shape,
          teaser__show_media,
          teaser__meta: showMetadata ? metadata : [],
          teaser__ctas: showActions ? currentActions : [],
          teaser__image__width: 847,
          teaser__image__height: 451,
        });
      },
    ),
  ),
  args: {
    ...widthControls.args,
    ...themeControls.args,
    teaser__style,
    teaser__layout,
    teaser__media__alignment,
    teaser__media__shape,
    teaserExample: 'workshop',
    teaser__show_media,
    showMetadata: true,
    showActions: true,
  },
  argTypes: {
    ...widthControls.argTypes,
    ...themeControls.argTypes,
    teaser__style: {
      name: 'Teaser Style',
      control: { type: 'select', labels: styleLabels },
      options: Object.keys(styleLabels),
      table: appearance,
    },
    teaser__layout: {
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
    teaser__media__alignment: {
      name: 'Media Alignment',
      description: 'Places the media at the start or end of the inline layout.',
      control: { type: 'select', labels: { left: 'Left', right: 'Right' } },
      options: ['left', 'right'],
      if: withMedia,
      table: appearance,
    },
    teaser__media__shape: {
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
    teaser__show_media: {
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
