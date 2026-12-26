/**
 * @file Presents the Page Title component controls in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { storybookContainerContext } from '../../util/storybookContainer.js';
import {
  createContainerWidthControls,
  gradientControl,
} from '../../util/storybookContainerControls.js';
import imageSchema from '../image/image.component.yml';
import image from '../image/image.twig';
import breadcrumbs from '../navigation/breadcrumbs/breadcrumbs.twig';
import schema from './page-title.component.yml';
import docs from './page-title.docs.js';
import template from './page-title.twig';

const widthControls = createContainerWidthControls({
  componentName: 'Page Title',
  defaultWidth: schema.props.properties.page_title__width.default,
});
const {
  page_title__gradient,
  page_title__layout,
  page_title__alignment,
  page_title__media_alignment,
  ...fixture
} = argsFromSchema(schema.props);
const actions = [
  { content: 'Browse titles', url: '/collections/film/titles' },
  { content: 'Plan a visit', url: '/visit' },
];
const breadcrumbsItems = [
  { text: 'Home', url: '/' },
  { text: 'Collections', url: '/collections' },
  { text: 'Explore the film collection' },
];
const mediaImage = {
  ...argsFromSchema(imageSchema.props),
  image__caption: 'A camera from the collection.',
  image__credit: null,
};

export default {
  title: 'Components/Page Title',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        {
          name: 'Components/Page Title: With Breadcrumbs',
          args: {
            showBreadcrumbs: true,
            showOverline: false,
            showSubheading: false,
            showPrimaryCta: false,
          },
        },
        {
          name: 'Components/Page Title: With Media',
          args: {
            showMedia: true,
            showOverline: false,
            showPrimaryCta: false,
          },
          globals: { colorwayVariation: 'dark' },
        },
      ],
    },
  },
  render: renderTwig(
    ({
      width,
      colorway,
      colorwayVariation,
      showOverline,
      showBreadcrumbs,
      showSubheading,
      showMedia,
      showPrimaryCta,
      showSecondaryCta,
      ...args
    }) =>
      template({
        ...fixture,
        ...args,
        page_title__width: width,
        page_title__colorway: colorway,
        page_title__colorway__variation: colorwayVariation,
        page_title__show_background: true,
        page_title__overline: showOverline ? 'Collections' : null,
        page_title__overline__url: showOverline ? '/collections' : null,
        page_title__subheading: showSubheading
          ? showMedia
            ? 'Discover how recording technology has changed.'
            : 'Find films, recordings, and production materials.'
          : null,
        page_title__description_content: showMedia
          ? '<p>The collection includes equipment from the first century of filmmaking.</p>'
          : null,
        page_title__ctas: showPrimaryCta
          ? actions.slice(0, showSecondaryCta ? 2 : 1)
          : [],
        page_title__breadcrumbs_content: showBreadcrumbs
          ? breadcrumbs({ breadcrumbs__items: breadcrumbsItems })
          : null,
        page_title__media_content: showMedia ? image(mediaImage) : null,
      }),
    { context: storybookContainerContext },
  ),
  args: {
    ...widthControls.args,
    page_title__gradient,
    page_title__layout,
    page_title__alignment,
    page_title__media_alignment,
    showOverline: true,
    showBreadcrumbs: false,
    showSubheading: true,
    showMedia: false,
    showPrimaryCta: true,
    showSecondaryCta: true,
  },
  argTypes: {
    ...widthControls.argTypes,
    page_title__gradient: gradientControl,
    page_title__layout: {
      name: 'Page Title Layout',
      control: {
        type: 'select',
        labels: { inline: 'Inline', stacked: 'Stacked' },
      },
      options: ['inline', 'stacked'],
      if: { arg: 'showMedia', truthy: true },
      table: { category: 'Appearance' },
    },
    page_title__alignment: {
      name: 'Page Title Alignment',
      control: {
        type: 'select',
        labels: { left: 'Left', center: 'Center', right: 'Right' },
      },
      options: ['left', 'center', 'right'],
      table: { category: 'Appearance' },
    },
    page_title__media_alignment: {
      name: 'Media Alignment',
      description: 'Positions the image beside the copy in the inline layout.',
      control: { type: 'select', labels: { left: 'Left', right: 'Right' } },
      options: ['left', 'right'],
      if: { arg: 'showMedia', truthy: true },
      table: { category: 'Appearance' },
    },
    showOverline: {
      name: 'Show Overline',
      control: 'boolean',
      table: { category: 'Content' },
    },
    showBreadcrumbs: {
      name: 'Show Breadcrumbs',
      control: 'boolean',
      table: { category: 'Content' },
    },
    showSubheading: {
      name: 'Show Subheading',
      control: 'boolean',
      table: { category: 'Content' },
    },
    showMedia: {
      name: 'Show Media',
      control: 'boolean',
      table: { category: 'Content' },
    },
    showPrimaryCta: {
      name: 'Show Primary CTA',
      control: 'boolean',
      table: { category: 'Content' },
    },
    showSecondaryCta: {
      name: 'Show Secondary CTA',
      control: 'boolean',
      if: { arg: 'showPrimaryCta', truthy: true },
      table: { category: 'Content' },
    },
  },
};

export const PageTitle = {};
