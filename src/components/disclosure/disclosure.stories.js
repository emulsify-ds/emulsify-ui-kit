/**
 * @file Previews a native disclosure and an exclusive group.
 */

import { renderTwig } from '@emulsify/core/storybook';

import { argsFromSchema } from '../../util/argsFromSchema.js';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import schema from './disclosure.component.yml';
import docs from './disclosure.docs.js';
import template from './disclosure.twig';

const width = createContainerWidthControls({
  componentName: 'Disclosure',
});
const theme = createContainerThemeControls({ componentName: 'Disclosure' });
const fixture = argsFromSchema(schema.props);
const appearance = { category: 'Appearance' };
const content = { category: 'Content' };
const behavior = { category: 'Behavior' };
const showMore = { arg: 'disclosure__style', eq: 'show-more' };

function paragraph(text, id = '') {
  const escaped = (text ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
  return escaped ? `<p${id ? ` id="${id}"` : ''}>${escaped}</p>` : '';
}

async function loadChevron() {
  const { getAssetText, whenAssetTextLoaded } =
    await import('virtual:emulsify-twig-asset-sources');
  const path = '@assets/icons/chevron-down.svg';
  // WebKit can finish loading a Twig asset before the preview subscribes.
  getAssetText(path);
  await whenAssetTextLoaded(path);
  return {};
}

export default {
  title: 'Components/Disclosure',
  tags: ['autodocs', 'experimental'],
  loaders: [loadChevron],
  parameters: {
    docs,
    percy: {
      additionalSnapshots: [
        {
          name: 'Components/Disclosure: Open',
          args: { disclosure__open: true },
        },
        {
          name: 'Components/Disclosure: Show More',
          args: { disclosure__style: 'show-more' },
        },
      ],
    },
  },
  render: renderTwig(
    withStorybookContainer((args) => {
      const props = {
        ...fixture,
        disclosure__summary: args.disclosure__summary,
        disclosure__content: paragraph(
          args.disclosure__content,
          'disclosure-eligibility-details',
        ),
        disclosure__excerpt: paragraph(args.disclosure__excerpt),
        disclosure__style: args.disclosure__style,
        disclosure__open: args.disclosure__open,
        disclosure__name: args.exclusiveGroup ? 'disclosure-preview' : null,
      };
      const first = template(props);
      if (!args.exclusiveGroup) return first;

      const groupItems = [
        [
          'Application deadline',
          'Submit your request by the end of the month.',
        ],
        [
          'Application decision',
          'We email the decision within five working days.',
        ],
      ];
      return [
        first,
        ...groupItems.map(([summary, body]) =>
          template({
            ...fixture,
            disclosure__name: props.disclosure__name,
            disclosure__summary: summary,
            disclosure__content: paragraph(body),
          }),
        ),
      ].join('');
    }),
  ),
  args: {
    ...width.args,
    ...theme.args,
    disclosure__style: fixture.disclosure__style,
    disclosure__summary: fixture.disclosure__summary,
    disclosure__content: fixture.disclosure__content,
    disclosure__excerpt: fixture.disclosure__excerpt,
    disclosure__open: fixture.disclosure__open,
    exclusiveGroup: false,
  },
  argTypes: {
    ...width.argTypes,
    ...theme.argTypes,
    disclosure__style: {
      name: 'Disclosure Style',
      control: {
        type: 'select',
        labels: { default: 'Default', 'show-more': 'Show More' },
      },
      options: ['default', 'show-more'],
      table: appearance,
    },
    disclosure__summary: {
      name: 'Summary',
      control: 'text',
      table: content,
    },
    disclosure__content: {
      name: 'Content',
      control: 'text',
      table: content,
    },
    disclosure__excerpt: {
      name: 'Excerpt',
      control: 'text',
      if: showMore,
      table: content,
    },
    disclosure__open: {
      name: 'Disclosure Open',
      control: 'boolean',
      table: behavior,
    },
    exclusiveGroup: {
      name: 'Exclusive Group',
      description: 'Shows three disclosures that share a group name.',
      control: 'boolean',
      table: behavior,
    },
  },
};

export const Disclosure = { name: 'Disclosure' };
