/**
 * @file Previews topic and status tags and removable filters.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../util/storybookContainer.js';
import schema from './tags.component.yml';
import docs from './tags.docs.js';
import './tags.js';
import { highlightTags } from '../../util/storybook-section-states.js';
import tagsTwig from './tags.twig';

const fixture = argsFromSchema(schema.props);
// A Tags-only install can still preview all the label treatments.
const contexts = import.meta.env
  ? import.meta.glob(['../cta/cta.twig', '../teaser/teaser.twig'], {
      eager: true,
    })
  : {};
const cta = contexts['../cta/cta.twig']?.default;
const teaser = contexts['../teaser/teaser.twig']?.default;
const views = [
  'standalone',
  ...(cta ? ['cta'] : []),
  ...(teaser ? ['teaser'] : []),
];
const accentedItems = [
  { title: 'Photography', color: 'primary', url: '/topics/photography' },
  { title: 'History', color: 'dark' },
  { title: 'Events', color: 'yellow', url: '/topics/events' },
  { title: 'Outdoors', color: 'green', url: '/topics/outdoors' },
  { title: 'Family', color: 'highlight', url: '/topics/family' },
  { title: 'Making', color: 'rebeccapurple', url: '/topics/making' },
];
const statusItems = [
  { title: 'Neutral', status: 'neutral' },
  { title: 'Information', status: 'info', url: '/status/information' },
  { title: 'Success', status: 'success' },
  { title: 'Warning', status: 'warning' },
  { title: 'Error', status: 'error' },
];
const removableItems = [
  { title: 'Health', url: '?topic=education', color: 'primary' },
  { title: 'Education', url: '?topic=health', color: 'green' },
];

export default {
  title: 'Components/Tags',
  tags: ['autodocs'],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        highlightTags,
        {
          name: 'Components/Tags: Beside a CTA',
          args: { tagsContext: 'cta' },
        },
        {
          name: 'Components/Tags: Inside a Teaser',
          args: {
            tagsContext: 'teaser',
            tagsAppearance: 'plain',
            showIcons: true,
          },
        },
        {
          name: 'Components/Tags: Statuses',
          args: { showStatuses: true },
        },
        {
          name: 'Components/Tags: Removable',
          args: {
            tagsStyle: 'removable',
            showColorAccents: false,
            showStatuses: false,
          },
        },
      ],
    },
  },
  render: renderTwig(
    withStorybookContainer(
      ({
        tagsStyle,
        tagsAppearance,
        tagsContext,
        showIcons,
        showColorAccents,
        showStatuses,
      }) => {
        const topicItems = showColorAccents
          ? accentedItems
          : fixture.tags__items;
        const filterItems = showColorAccents
          ? removableItems
          : removableItems.map(({ title, url }) => ({ title, url }));
        const inCard = tagsContext === 'teaser' && teaser;
        const removable = !inCard && tagsStyle === 'removable';
        const items = removable
          ? filterItems
          : showStatuses
            ? statusItems
            : topicItems;
        const labels = tagsTwig({
          ...fixture,
          tags__appearance: tagsAppearance,
          tags__style: removable ? 'removable' : 'default',
          tags__items: items.map((item) => ({
            ...item,
            icon: showIcons ? 'tag' : null,
            // Teaser's summary slot takes non-interactive content.
            url: inCard ? null : item.url,
          })),
        });
        if (inCard) {
          return teaser({
            teaser__heading: 'Photography in the park',
            teaser__url: '/events/photography-in-the-park',
            teaser__show_media: false,
            teaser__summary_content: labels,
          });
        }
        if (tagsContext === 'cta' && cta) {
          const action = cta({
            cta__element: 'a',
            cta__text: 'Browse events',
            cta__url: '/events',
            cta__modifiers: ['primary'],
          });
          return `<div class="sb-tags-comparison">${labels}${action}</div>`;
        }
        return labels;
      },
    ),
    { context: storybookContainerContext },
  ),
  args: {
    tagsAppearance: fixture.tags__appearance,
    tagsStyle: fixture.tags__style,
    tagsContext: 'standalone',
    showIcons: false,
    showColorAccents: false,
    showStatuses: false,
  },
  argTypes: {
    tagsAppearance: {
      name: 'Tags Appearance',
      control: {
        type: 'select',
        labels: { soft: 'Soft', outline: 'Outline', plain: 'Plain' },
      },
      options: ['soft', 'outline', 'plain'],
      table: { category: 'Appearance' },
    },
    tagsStyle: {
      name: 'Tags Style',
      if: { arg: 'tagsContext', neq: 'teaser' },
      control: {
        type: 'select',
        labels: { default: 'Default', removable: 'Removable' },
      },
      options: ['default', 'removable'],
      table: { category: 'Appearance' },
    },
    tagsContext: {
      name: 'Tags Context',
      description: 'Teaser summaries show static labels only.',
      control: {
        type: 'select',
        labels: {
          standalone: 'Tags Only',
          cta: 'Beside a CTA',
          teaser: 'Inside a Teaser',
        },
      },
      options: views,
      table: { category: 'Content' },
    },
    showIcons: {
      name: 'Show Icons',
      control: 'boolean',
      table: { category: 'Content' },
    },
    showStatuses: {
      name: 'Show Statuses',
      control: 'boolean',
      if: { arg: 'tagsStyle', eq: 'default' },
      table: { category: 'Content' },
    },
    showColorAccents: {
      name: 'Show Color Accents',
      control: 'boolean',
      if: { arg: 'showStatuses', truthy: false },
      table: { category: 'Content' },
    },
  },
};

export const Tags = {};
