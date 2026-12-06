/**
 * @file Previews teaser presets, styles, media layouts, and optional content.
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
  teaser__media__alignment,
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
const presets = {
  event: {
    label: 'Event',
    props: {
      teaser__heading: 'Volcano field workshop',
      teaser__content: 'Explore how the landscape recovers after an eruption.',
      teaser__url: './?path=/story/examples-basic--basic',
      teaser__date: {
        datetime: '2027-06-12',
        day: '12',
        month: 'Jun',
        label: 'June 12, 2027',
      },
      teaser__meta: [
        { label: 'Time', value: '10:00 a.m.', icon: 'clock' },
        { label: 'Location', value: 'Mount St. Helens', icon: 'location' },
      ],
      teaser__ctas: [{ content: 'View workshop', icon: 'arrow-right' }],
      teaser__image__src:
        'assets/images/example/gallery/mount-st-helens-thumb.webp',
      teaser__image__alt: 'A satellite view of Mount St. Helens',
      teaser__image__width: 600,
      teaser__image__height: 400,
    },
  },
  publication: {
    label: 'Publication',
    props: {
      teaser__heading: 'Namib dunes satellite image',
      teaser__content:
        'A downloadable image from the Earth photography collection.',
      teaser__url: './?path=/story/components-gallery--gallery',
      teaser__image__src:
        'assets/images/example/gallery/namib-dunes-thumb.webp',
      teaser__image__alt: 'Ridges of sand across the Namib Desert',
      teaser__image__width: 600,
      teaser__image__height: 400,
      teaser__file: {
        url: 'assets/images/example/gallery/namib-dunes.webp',
        type: 'WebP',
        size: '169 KB',
      },
    },
  },
  navigation: {
    label: 'Navigation',
    props: {
      teaser__heading: 'Browse the icon library',
      teaser__content: 'Find a Material Symbol for your next component.',
      teaser__url: './?path=/story/guides-icon-browser--icon-browser',
    },
  },
  profile: {
    label: 'Profile',
    props: {
      teaser__heading: 'Eara Mclusky',
      teaser__subheading: 'Science outreach coordinator',
      teaser__content:
        'Eara runs workshops that make science easier to explore.',
      teaser__url: './?path=/story/examples-home--home',
      teaser__image__src: 'assets/images/example/watch-Image.png',
      teaser__image__alt: '',
      teaser__image__decorative: true,
      teaser__image__width: 300,
      teaser__image__height: 300,
      teaser__links: [
        { content: 'Email', url: 'mailto:eara@example.org', icon: 'mail' },
        { content: 'Call', url: 'tel:+12025550123', icon: 'call' },
        {
          content: 'Projects',
          url: './?path=/story/examples-basic--basic',
          icon: 'link',
        },
      ],
    },
  },
  result: {
    label: 'Result',
    props: {
      teaser__heading: 'Style with theme tokens',
      teaser__summary_content:
        '<p>Use <mark>theme tokens</mark> to give components consistent colors and spacing.</p>',
      teaser__url: './?path=/docs/guides-theming--docs',
      teaser__display_url: 'example.org › guides › theming',
      teaser__meta: [
        { label: 'Type', value: 'Guide' },
        { label: 'Updated', value: 'May 8, 2027' },
      ],
    },
  },
};
const styleLabels = {
  minimal: 'Minimal',
  framed: 'Framed',
  card: 'Card',
  postcard: 'Postcard',
  spotlight: 'Spotlight',
};
const shapeLabels = {
  default: 'Default',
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
        ...Object.entries(presets).map(([teaserPreset, { label }]) => ({
          name: `Components/Teaser: ${label}`,
          args: { teaserPreset, teaser__style: 'card' },
        })),
      ],
    },
  },
  render: renderTwig(
    withStorybookContainer(
      ({
        teaserExample,
        teaserPreset,
        teaser__style,
        teaser__layout,
        teaser__media__alignment,
        teaser__media__shape,
        teaser__show_media,
        showMetadata,
        showActions,
      }) => {
        const workspace = teaserExample === 'workspace';
        const preset = presets[teaserPreset]?.props;
        const selected = preset ?? (workspace ? workspaceFixture : {});
        const currentMetadata = preset ? (preset.teaser__meta ?? []) : metadata;
        const currentActions = preset
          ? (preset.teaser__ctas ?? [])
          : workspace
            ? workspaceActions
            : actions;
        return teaserTwig({
          ...fixture,
          teaser__date: null,
          teaser__file: null,
          teaser__links: [],
          teaser__display_url: null,
          teaser__image__width: 847,
          teaser__image__height: 451,
          ...(preset && {
            teaser__overline: null,
            teaser__content: null,
            teaser__image__src: null,
            teaser__image__alt: null,
          }),
          ...selected,
          teaser__preset: preset ? teaserPreset : null,
          teaser__style,
          teaser__layout: teaser__layout === 'default' ? null : teaser__layout,
          teaser__media__alignment,
          teaser__media__shape:
            teaser__media__shape === 'default' ? null : teaser__media__shape,
          teaser__show_media:
            teaserPreset === 'result' ? null : teaser__show_media,
          teaser__meta: showMetadata ? currentMetadata : [],
          teaser__ctas: showActions ? currentActions : [],
        });
      },
    ),
  ),
  args: {
    ...widthControls.args,
    ...themeControls.args,
    teaserPreset: 'default',
    teaser__style,
    teaser__layout: 'default',
    teaser__media__alignment,
    teaser__media__shape: 'default',
    teaserExample: 'workshop',
    teaser__show_media,
    showMetadata: true,
    showActions: true,
  },
  argTypes: {
    ...widthControls.argTypes,
    ...themeControls.argTypes,
    teaserPreset: {
      name: 'Teaser Preset',
      description:
        'Loads an example with matching content and layout defaults.',
      control: {
        type: 'select',
        labels: {
          default: 'Default',
          ...Object.fromEntries(
            Object.entries(presets).map(([key, { label }]) => [key, label]),
          ),
        },
      },
      options: ['default', ...Object.keys(presets)],
      table: appearance,
    },
    teaser__style: {
      name: 'Teaser Style',
      control: { type: 'select', labels: styleLabels },
      options: Object.keys(styleLabels),
      table: appearance,
    },
    teaser__layout: {
      name: 'Teaser Layout',
      control: {
        type: 'select',
        labels: { default: 'Default', stacked: 'Stacked', inline: 'Inline' },
      },
      options: ['default', 'stacked', 'inline'],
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
      if: { arg: 'teaserPreset', eq: 'default' },
      table: content,
    },
    teaser__show_media: {
      name: 'Show Media',
      control: 'boolean',
      if: { arg: 'teaserPreset', neq: 'result' },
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
