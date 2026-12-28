/**
 * @file Previews Loading on its own and below a busy grid of workshops.
 */

import { renderTwig } from '@emulsify/core/storybook';
import grid from '../../layout/grid/grid.twig';
import { argsFromSchema } from '../../util/argsFromSchema.js';
import { loadingExamples } from '../../util/storybook-section-states.js';
import {
  storybookContainerContext,
  withStorybookContainer,
} from '../../util/storybookContainer.js';
import { createContainerWidthControls } from '../../util/storybookContainerControls.js';
import schema from './loading.component.yml';
import docs from './loading.docs.js';
import loading from './loading.twig';

const width = createContainerWidthControls({ componentName: 'Loading' });
const fixture = argsFromSchema(schema.props);
const appearance = { category: 'Appearance' };
const content = { category: 'Content' };
const knownProgress = { arg: 'loading__style', eq: 'bar' };

// A project can install Loading without Teaser.
const templates = import.meta.env
  ? import.meta.glob(['../heading/heading.twig', '../teaser/teaser.twig'], {
      eager: true,
    })
  : {};
const heading = templates['../heading/heading.twig']?.default;
const teaser = templates['../teaser/teaser.twig']?.default;
const gridAvailable = Boolean(heading && teaser);

function workshopGrid(indicator) {
  const workshops = [
    {
      title: 'Mount St. Helens field walk',
      date: { datetime: '2027-06-12', label: 'June 12, 2027' },
      image: 'mount-st-helens',
    },
    {
      title: 'Photographing the night sky',
      date: { datetime: '2027-06-19', label: 'June 19, 2027' },
      image: 'aurora',
    },
  ];

  return grid({
    grid__columns: 2,
    grid__spacing: 'half',
    grid__heading: heading({
      heading__level: 2,
      heading__content: 'Upcoming workshops',
      heading__attributes: { id: 'loading-workshops' },
    }),
    grid__inner__attributes: {
      role: 'region',
      'aria-labelledby': 'loading-workshops',
      'aria-busy': 'true',
      style: 'margin-block: var(--space-20)',
    },
    grid__content: workshops
      .map(({ title, date, image }) =>
        teaser({
          teaser__preset: 'event',
          teaser__style: 'card',
          teaser__heading: title,
          teaser__date: date,
          teaser__image: {
            src: `./assets/images/example/gallery/${image}-thumb.webp`,
            width: 600,
            height: 400,
            alt: '',
            decorative: true,
          },
        }),
      )
      .join(''),
    // Keep announcements outside the region whose updates are deferred.
    grid__suffix: indicator,
  });
}

export default {
  title: 'Components/Loading',
  tags: ['autodocs', 'experimental'],
  parameters: {
    docs,
    percy: {
      percyCSS: `.loading :is(.loading__ring, .loading__stroke, .loading__fill) {
        animation-play-state: paused !important;
        animation-delay: -0.5s !important;
      }`,
      additionalSnapshots: loadingExamples,
    },
  },
  render: renderTwig(
    withStorybookContainer((args) => {
      const style = args.loading__style;
      const indicator = loading({
        ...fixture,
        loading__style: style === 'indeterminateBar' ? 'bar' : style,
        loading__size: args.loading__size,
        loading__label: args.loading__label,
        loading__show_label: args.loading__show_label,
        loading__value: style === 'bar' ? args.loading__value : null,
        loading__show_value: style === 'bar' && args.loading__show_value,
        loading__message: args.loading__message,
      });
      return gridAvailable && args.showTeaserGrid
        ? workshopGrid(indicator)
        : indicator;
    }),
    { context: storybookContainerContext },
  ),
  args: {
    ...width.args,
    loading__style: fixture.loading__style,
    loading__size: fixture.loading__size,
    loading__show_label: fixture.loading__show_label,
    loading__show_value: true,
    loading__label: fixture.loading__label,
    loading__value: 42,
    loading__message: '',
    ...(gridAvailable && { showTeaserGrid: false }),
  },
  argTypes: {
    ...width.argTypes,
    loading__style: {
      name: 'Loading Style',
      control: {
        type: 'select',
        labels: {
          arc: 'Arc',
          orbit: 'Orbit',
          dash: 'Dash',
          bar: 'Bar',
          indeterminateBar: 'Indeterminate Bar',
        },
      },
      options: [
        ...schema.props.properties.loading__style.enum.filter(Boolean),
        'indeterminateBar',
      ],
      table: appearance,
    },
    loading__size: {
      name: 'Loading Size',
      control: {
        type: 'select',
        labels: { small: 'Small', medium: 'Medium', large: 'Large' },
      },
      options: schema.props.properties.loading__size.enum.filter(Boolean),
      table: appearance,
    },
    loading__show_label: {
      name: 'Show Label',
      control: 'boolean',
      table: appearance,
    },
    loading__show_value: {
      name: 'Show Percentage',
      control: 'boolean',
      if: knownProgress,
      table: appearance,
    },
    loading__label: {
      name: 'Label',
      description: 'Names the task for screen readers even when hidden.',
      control: 'text',
      table: content,
    },
    loading__value: {
      name: 'Progress',
      control: { type: 'range', min: 0, max: 100, step: 1 },
      if: knownProgress,
      table: content,
    },
    loading__message: {
      name: 'Message',
      control: 'text',
      table: content,
    },
    ...(gridAvailable && {
      showTeaserGrid: {
        name: 'Show Teaser Grid',
        control: 'boolean',
        table: content,
      },
    }),
  },
};

export const Loading = {};
