/**
 * @file Presents Components/Navigation/Breadcrumbs examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import '../base/base.js';
import { argsFromSchema } from '../../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../../util/storybookContainer.js';
import { createContainerThemeControls } from '../../../util/storybookContainerControls.js';
import schema from './breadcrumbs.component.yml';
import docs from './breadcrumbs.docs.js';
import template from './breadcrumbs.twig';

const themeControls = createContainerThemeControls({
  componentName: 'Breadcrumbs',
});
const { breadcrumbs__items, breadcrumbs__label, ...fixture } = argsFromSchema(
  schema.props,
);
const longTrail = [
  breadcrumbs__items[0],
  { text: 'Resident services', url: '/resident-services' },
  { text: 'Education and recreation', url: '/education-and-recreation' },
  { text: 'Community learning', url: '/community-learning' },
  { text: 'Cultural resources', url: '/cultural-resources' },
  ...breadcrumbs__items.slice(1),
];

export default {
  title: 'Components/Navigation/Breadcrumbs',
  tags: ['autodocs'],
  parameters: {
    docs,
    controls: { exclude: ['narrowPreview'] },
    percy: {
      additionalSnapshots: [
        {
          name: 'Components/Navigation/Breadcrumbs: Narrow',
          args: { breadcrumbCount: longTrail.length, narrowPreview: true },
          widths: [320],
          responsiveSnapshotCapture: true,
          waitForSelector:
            '.breadcrumbs[data-menu-scroll-state="start"] .js-menu__scroll[data-menu-scroll="previous"]:not([hidden])',
        },
      ],
    },
  },
  render: renderTwig(
    withStorybookContainer(
      ({ breadcrumbs__label, breadcrumbCount, narrowPreview }) =>
        template({
          ...fixture,
          breadcrumbs__label,
          breadcrumbs__attributes: narrowPreview
            ? { style: 'max-inline-size: 18rem' }
            : undefined,
          breadcrumbs__items: (breadcrumbCount > breadcrumbs__items.length
            ? longTrail
            : breadcrumbs__items
          ).slice(-breadcrumbCount),
        }),
    ),
  ),
  args: {
    ...themeControls.args,
    narrowPreview: false,
    breadcrumbCount: breadcrumbs__items.length,
    breadcrumbs__label,
  },
  argTypes: {
    ...themeControls.argTypes,
    narrowPreview: {
      name: 'Preview Narrow Trail',
      control: 'boolean',
      table: { category: 'Appearance' },
    },
    breadcrumbCount: {
      name: 'Breadcrumb Count',
      control: {
        type: 'range',
        min: 1,
        max: longTrail.length,
        step: 1,
      },
      table: { category: 'Content' },
    },
    breadcrumbs__label: {
      name: 'Navigation Label',
      control: 'text',
      table: { category: 'Behavior' },
    },
  },
};

export const Breadcrumbs = {};
